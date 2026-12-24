---
name: add-backend-feature
description: Add a domain module, endpoint, use-case service, repository, or database table to the NestJS backend, following its layers. Use when adding or changing an API route, a Prisma model, or persistence in apps/backend.
---

# Add a backend feature

Work from the database outwards. For an endpoint that needs no new table or query, start at step 5. The layer rules are in `apps/backend/AGENTS.md`.

The examples add notes that belong to the signed-in user. Paths are relative to the repository root.

## 1. Change the schema

Add the model to `apps/backend/prisma/schema.prisma`:

```prisma
model Note {
  id        String   @id @default(uuid())
  title     String
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())

  @@index([userId])
  @@map("note")
}
```

A relation needs a field on both sides, so also add `notes Note[]` to `User`. That adds no column to Better Auth's table.

With the development database running, create the migration and regenerate the client:

```sh
bun run --cwd apps/backend db:migrate --name add_note
bun run --cwd apps/backend db:generate
```

Read the generated SQL before continuing, and commit it. If Prisma asks to reset the database, stop and ask the user, because that deletes their data.

## 2. Add the entity

Derive it from the Prisma type, so a schema change that breaks it fails to compile. Pick only what the feature needs.

```ts
// apps/backend/src/database/entities/note.entity.ts
import type { Note as PrismaNote } from '../../generated/prisma/client';

export type Note = Pick<PrismaNote, 'id' | 'title' | 'createdAt'>;
```

## 3. Add the contract

```ts
// apps/backend/src/database/interfaces/note.repository.interface.ts
import { Note } from '../entities';

export type CreateNoteData = {
  title: string;
  userId: string;
};

export interface INoteRepository {
  findByUser(userId: string): Promise<Note[]>;
  create(data: CreateNoteData): Promise<Note>;
}

export const NOTE_REPOSITORY = Symbol('INoteRepository');
```

## 4. Add the repository

```ts
// apps/backend/src/database/repositories/prisma-note.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma';
import { Note } from '../entities';
import type { CreateNoteData, INoteRepository } from '../interfaces';

const noteSelect = { id: true, title: true, createdAt: true } as const;

@Injectable()
export class PrismaNoteRepository implements INoteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUser(userId: string): Promise<Note[]> {
    return this.prisma.note.findMany({
      where: { userId },
      select: noteSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(data: CreateNoteData): Promise<Note> {
    return this.prisma.note.create({ data, select: noteSelect });
  }
}
```

Export all three files from the `index.ts` in their directories.

## 5. Add the services

Write one service per use case, and put business rules here.

```ts
// apps/backend/src/modules/notes/services/create-note.service.ts
import { Inject, Injectable } from '@nestjs/common';
import type { Note } from '../../../database/entities';
import {
  NOTE_REPOSITORY,
  type CreateNoteData,
  type INoteRepository,
} from '../../../database/interfaces';

@Injectable()
export class CreateNoteService {
  constructor(
    @Inject(NOTE_REPOSITORY)
    private readonly noteRepository: INoteRepository,
  ) {}

  create(data: CreateNoteData): Promise<Note> {
    return this.noteRepository.create(data);
  }
}
```

```ts
// apps/backend/src/modules/notes/services/list-notes.service.ts
import { Inject, Injectable } from '@nestjs/common';
import type { Note } from '../../../database/entities';
import {
  NOTE_REPOSITORY,
  type INoteRepository,
} from '../../../database/interfaces';

@Injectable()
export class ListNotesService {
  constructor(
    @Inject(NOTE_REPOSITORY)
    private readonly noteRepository: INoteRepository,
  ) {}

  forUser(userId: string): Promise<Note[]> {
    return this.noteRepository.findByUser(userId);
  }
}
```

```ts
// apps/backend/src/modules/notes/services/index.ts
export * from './create-note.service';
export * from './list-notes.service';
```

## 6. Add the DTO and controller

The global `ValidationPipe` checks DTO classes and drops properties that have no validation decorator, so decorate every property.

```ts
// apps/backend/src/modules/notes/dto/create-note.dto.ts
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateNoteDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;
}
```

```ts
// apps/backend/src/modules/notes/dto/index.ts
export * from './create-note.dto';
```

Take the user ID from the session, never from the request. When loading one record by ID, check that it belongs to that user.

```ts
// apps/backend/src/modules/notes/notes.controller.ts
import { Body, Controller, Get, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { CreateNoteDto } from './dto';
import { CreateNoteService, ListNotesService } from './services';

@Controller('notes')
export class NotesController {
  constructor(
    private readonly createNote: CreateNoteService,
    private readonly listNotes: ListNotesService,
  ) {}

  @Get()
  list(@Session() session: UserSession) {
    return this.listNotes.forUser(session.user.id);
  }

  @Post()
  create(@Session() session: UserSession, @Body() body: CreateNoteDto) {
    return this.createNote.create({
      title: body.title,
      userId: session.user.id,
    });
  }
}
```

## 7. Add the module

```ts
// apps/backend/src/modules/notes/notes.module.ts
import { Module } from '@nestjs/common';
import { NOTE_REPOSITORY } from '../../database/interfaces';
import { PrismaNoteRepository } from '../../database/repositories';
import { NotesController } from './notes.controller';
import { CreateNoteService, ListNotesService } from './services';

@Module({
  controllers: [NotesController],
  providers: [
    { provide: NOTE_REPOSITORY, useClass: PrismaNoteRepository },
    CreateNoteService,
    ListNotesService,
  ],
})
export class NotesModule {}
```

Add it to `imports` in `apps/backend/src/app.module.ts`. A missing provider only fails when the app starts, not when it compiles.

## 8. Test it

Test the services with a fake repository:

```ts
// apps/backend/src/modules/notes/services/list-notes.service.spec.ts
import type { INoteRepository } from '../../../database/interfaces';
import { ListNotesService } from './list-notes.service';

describe('ListNotesService', () => {
  it("returns the user's notes", async () => {
    const note = { id: '1', title: 'First', createdAt: new Date() };

    const repository: INoteRepository = {
      findByUser: (userId) => Promise.resolve(userId === 'ada' ? [note] : []),
      create: () => Promise.reject(new Error('not used')),
    };

    const service = new ListNotesService(repository);

    await expect(service.forUser('ada')).resolves.toEqual([note]);
    await expect(service.forUser('bob')).resolves.toEqual([]);
  });
});
```

Then run the root checks and the e2e tests, which start the whole app and so catch missing providers. Finally, call the endpoint both signed in and signed out; signed out should return 401.

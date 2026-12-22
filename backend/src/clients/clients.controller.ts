import { createHash, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  HttpCode,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ClientsService, type ClientInput } from './clients.service.js';

const adminKey = process.env.ADMIN_API_KEY;
if (!adminKey) {
  throw new Error(
    'ADMIN_API_KEY is not set: copy backend/.env.example to backend/.env',
  );
}

const digest = (s: string) => createHash('sha256').update(s).digest();

@Injectable()
export class AdminKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const sent = context.switchToHttp().getRequest().headers['x-admin-key'];
    if (
      typeof sent !== 'string' ||
      !timingSafeEqual(digest(sent), digest(adminKey!))
    ) {
      throw new UnauthorizedException();
    }
    return true;
  }
}

function found<T>(client: T | null): T {
  if (!client) throw new NotFoundException();
  return client;
}

// A review id is a Mongo ObjectId; anything else can't exist.
function reviewId(id: string): string {
  if (!/^[a-f0-9]{24}$/.test(id)) throw new NotFoundException();
  return id;
}

@Controller('clients')
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get(':code')
  async get(@Param('code') code: string) {
    return found(await this.clients.findActive(code));
  }
}

@Controller('admin/clients')
@UseGuards(AdminKeyGuard)
export class AdminClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get()
  list() {
    return this.clients.list();
  }

  @Get(':code')
  async get(@Param('code') code: string) {
    return found(await this.clients.findAny(code));
  }

  @Post()
  create(@Body() input: ClientInput) {
    return this.clients.create(input);
  }

  @Patch(':code')
  async update(
    @Param('code') code: string,
    @Body() input: Partial<ClientInput>,
  ) {
    return found(await this.clients.update(code, input));
  }

  // Called by the tap page's copy report, through Next.
  @Post(':code/reviews/:id/used')
  @HttpCode(204)
  async markUsed(@Param('code') code: string, @Param('id') id: string) {
    if (!(await this.clients.markUsed(code, reviewId(id)))) {
      throw new NotFoundException();
    }
  }

  // Takes seconds: the AI writes the batch. 502 with the reason if it fails.
  @Post(':code/reviews/write')
  async writeReviews(@Param('code') code: string) {
    return found(await this.clients.writeBatch(code));
  }

  @Post(':code/reviews')
  async addReview(
    @Param('code') code: string,
    @Body() body: { text?: unknown } | undefined,
  ) {
    if (typeof body?.text !== 'string') {
      throw new BadRequestException('Write the review text first');
    }
    return found(await this.clients.addReview(code, body.text));
  }

  @Delete(':code/reviews/:id')
  async deleteReview(@Param('code') code: string, @Param('id') id: string) {
    return found(await this.clients.deleteReview(code, reviewId(id)));
  }
}

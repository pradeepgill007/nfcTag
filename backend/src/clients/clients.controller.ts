import { createHash, timingSafeEqual } from 'node:crypto';
import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ClientsService,
  type ClientApi,
  type ClientInput,
} from './clients.service.js';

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

function found(client: ClientApi | null): ClientApi {
  if (!client) throw new NotFoundException();
  return client;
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
}

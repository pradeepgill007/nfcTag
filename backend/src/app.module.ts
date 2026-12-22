import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CLIENT_MODEL, ClientSchema } from './clients/client.schema.js';
import {
  AdminClientsController,
  ClientsController,
} from './clients/clients.controller.js';
import { ClientsService } from './clients/clients.service.js';

const mongodbUri = process.env.MONGODB_URI;
if (!mongodbUri) {
  throw new Error(
    'MONGODB_URI is not set: copy backend/.env.example to backend/.env',
  );
}
if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is not set: add it to backend/.env');
}

@Module({
  imports: [
    MongooseModule.forRoot(mongodbUri),
    MongooseModule.forFeature([{ name: CLIENT_MODEL, schema: ClientSchema }]),
  ],
  controllers: [ClientsController, AdminClientsController],
  providers: [ClientsService],
})
export class AppModule {}

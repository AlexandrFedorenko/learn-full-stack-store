import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import { AppConfig } from '../config/app-config.service';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter;

  constructor(private readonly config: AppConfig) {
    const user = config.get('SMTP_USER');
    this.transport = createTransport({
      host: config.get('SMTP_HOST'),
      port: config.get('SMTP_PORT'),
      secure: config.get('SMTP_PORT') === 465,
      ...(user && { auth: { user, pass: config.get('SMTP_PASS') } }),
    });
  }

  async send(to: string, { subject, html }: { subject: string; html: string }) {
    await this.transport.sendMail({ from: this.config.get('MAIL_FROM'), to, subject, html });
    this.logger.log(`Mail "${subject}" → ${to}`);
  }
}

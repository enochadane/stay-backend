import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { EmailService } from './email.service';
import { SupportEmailDto } from './dto/support-email.dto';

/**
 * Controller for handling support email requests within the application.
 * This class processes incoming support inquiries and forwards them
 * to the appropriate support email address using the EmailService.
 */
@Controller('support')
@ApiTags('Support')
export class SupportController {
	private readonly logger = new AppLogger(SupportController.name);

	constructor(private readonly emailService: EmailService) {}

	/**
	 * Sends a support email with the provided information.
	 * @param dto - The data transfer object containing support request details.
	 * @returns A promise that resolves when the email is sent.
	 */
	@Post('email')
	async sendSupportEmail(@Body() dto: SupportEmailDto) {
		this.logger.log(`Sending support email from ${dto.email} with topic: ${dto.topic}`);

		const formattedDate = new Date().toLocaleString();

		// Format text email
		const textContent = `
Support Request: ${dto.topic}
From: ${dto.email}
Phone: ${dto.phone || 'Not provided'}
Date: ${formattedDate}

Message:
${dto.message}
`;

		// Format HTML email
		const htmlContent = `
<h2>Support Request: ${dto.topic}</h2>
<p><strong>From:</strong> ${dto.email}</p>
<p><strong>Phone:</strong> ${dto.phone || 'Not provided'}</p>
<p><strong>Date:</strong> ${formattedDate}</p>
<p><strong>Message:</strong></p>
<div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px;">
	${dto.message.replace(/\n/g, '<br>')}
</div>
`;

		// Use the EmailService's sendDirectEmail method
		await this.emailService.sendDirectEmail({
			to: this.emailService.supportEmail.email,
			from: this.emailService.fromEmail,
			subject: `Support Request: ${dto.topic}`,
			text: textContent,
			html: htmlContent,
		});

		return { success: true, message: 'Support email sent successfully' };
	}
}

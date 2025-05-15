import { validate } from 'class-validator';
import { SupportEmailDto } from './support-email.dto';

describe('SupportEmailDto', () => {
	// Helper function to create a valid DTO
	const createValidDto = () => {
		const dto = new SupportEmailDto();
		dto.topic = 'Valid Topic';
		dto.email = 'valid@example.com';
		dto.message = 'This is a valid message';
		return dto;
	};

	it('should pass validation with all valid fields', async () => {
		const dto = createValidDto();
		dto.phone = '123-456-7890';

		const errors = await validate(dto);

		expect(errors.length).toBe(0);
	});

	it('should pass validation without phone (optional)', async () => {
		const dto = createValidDto();
		// phone is intentionally not set

		const errors = await validate(dto);

		expect(errors.length).toBe(0);
	});

	describe('validation failures', () => {
		it('should fail with missing topic', async () => {
			const dto = createValidDto();
			dto.topic = undefined;

			const errors = await validate(dto);

			expect(errors.length).toBeGreaterThan(0);
			expect(errors[0].property).toBe('topic');
		});

		it('should fail with missing email', async () => {
			const dto = createValidDto();
			dto.email = undefined;

			const errors = await validate(dto);

			expect(errors.length).toBeGreaterThan(0);
			expect(errors[0].property).toBe('email');
		});

		it('should fail with invalid email format', async () => {
			const dto = createValidDto();
			dto.email = 'not-an-email';

			const errors = await validate(dto);

			expect(errors.length).toBeGreaterThan(0);
			expect(errors[0].property).toBe('email');
			expect(errors[0].constraints).toHaveProperty('isEmail');
		});

		it('should fail with missing message', async () => {
			const dto = createValidDto();
			dto.message = undefined;

			const errors = await validate(dto);

			expect(errors.length).toBeGreaterThan(0);
			expect(errors[0].property).toBe('message');
		});

		it('should fail with empty strings', async () => {
			const dto = new SupportEmailDto();
			dto.topic = '';
			dto.email = '';
			dto.message = '';

			const errors = await validate(dto);

			expect(errors.length).toBeGreaterThan(0);
			expect(errors.some((e) => e.property === 'topic')).toBeTruthy();
			expect(errors.some((e) => e.property === 'email')).toBeTruthy();
			expect(errors.some((e) => e.property === 'message')).toBeTruthy();
		});
	});
});

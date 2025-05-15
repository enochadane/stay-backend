import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { V3InventoryService } from '@/v3/v3-inventory.service';
import fs from 'fs';

const TABLES = [
	'amenity_categories',
	'amenity_details',
	'amenity_options',
	'amenity_subcategories',
	'amenity_subdetails',
	'amenity_suboptions',
	'bathroom_types',
	'bed_types',
];

@Injectable()
export class ConstantsMigrationService {
	readonly logger = new AppLogger(ConstantsMigrationService.name);
	constructor(private readonly v3InventoryService: V3InventoryService) {
		// this.migrate();
	}

	/**
	 * Service for managing constants migration operations.
	 * This class implements the logic to migrate constant data from one system to another,
	 * ensuring that all necessary data is transferred accurately and efficiently.
	 * It promotes data integrity and consistency during the migration process,
	 * facilitating smooth transitions between systems.
	 *
	 * @returns Promise<void>
	 */
	async migrate() {
		const queryRunner = this.v3InventoryService.dataSource.createQueryRunner();
		await queryRunner.connect();
		const staticData = await this.queryData(queryRunner);
		await fs.promises.writeFile('./src/constants/amenities.json', JSON.stringify(staticData.amenities, null, 4));
		await queryRunner.release();
	}

	/**
	 * @param queryRunner QueryRunner
	 * @returns Promise<{amenities: any[], amenity_categories: any[], amenity_details: any[], amenity_options: any[], amenity_subcategories: any[], amenity_subdetails: any[], amenity_suboptions: any[], bathroom_types: any[], bed_types: any[]}>
	 */
	async queryData(queryRunner: QueryRunner) {
		const data = { amenities: [] };
		await Promise.all(
			TABLES.map(async (table) => {
				const tableName = table;
				const results = await queryRunner.query(`SELECT * FROM ${tableName} WHERE status = 'active'`);
				data[tableName] = results;
				this.logger.debug({ [tableName]: results.length }, 'Static data fetched');
			}),
		);

		data.amenities = this.parseAmenityData(data);

		return data;
	}

	/**
	 * @param staticData {amenity_categories: any[], amenity_subcategories: any[], amenity_details: any[], amenity_options: any[], amenity_subdetails: any[], amenity_suboptions: any[]}
	 * @returns {key: string, name: string, subCategories: {key: string, name: string, details: {key: string, name: string, inputType: string, isSecret: boolean, isForCustom: boolean, options: {key: string, name: string, description: string, subDetails: {key: string, name: string, inputType: string, subOptions: {key: string, name: string, helperText: string}[]}[]}[]}[]}[]
	 */
	parseAmenityData(staticData: any) {
		const categories = staticData.amenity_categories || [];
		const subCategories = staticData.amenity_subcategories || [];
		const details = staticData.amenity_details || [];
		const options = staticData.amenity_options || [];
		const subDetails = staticData.amenity_subdetails || [];
		const subOptions = staticData.amenity_suboptions || [];

		const getDetails = (subCategory) =>
			details
				.filter((detail) => detail.parent_subcategory_id === subCategory.subcategory_id)
				.map((detail) => ({
					key: detail.locale_key,
					name: detail.prompt_en,
					inputType: detail.input_type,
					isSecret: detail.is_secret,
					isForCustom: detail.is_for_custom,
					options: getOptions(detail),
				}));

		const getOptions = (detail) =>
			options
				.filter((option) => option.parent_detail_id === detail.detail_id)
				.map((option) => ({
					key: option.locale_key,
					name: option.name_en,
					description: option.description_en,
					subDetails: getSubDetails(option),
				}));

		const getSubDetails = (option) =>
			subDetails
				.filter((subDetail) => subDetail.parent_option_locale_key === option.locale_key)
				.map((subDetail) => ({
					key: subDetail.locale_key,
					name: subDetail.prompt_en,
					inputType: subDetail.input_type,
					subOptions: getSubOptions(subDetail),
				}));

		const getSubOptions = (subDetail) =>
			subOptions
				.filter((subOption) => subOption.parent_subdetail_locale_key === subDetail.locale_key)
				.map((subOption) => ({
					key: subOption.locale_key,
					name: subOption.name_en,
					helperText: subOption.helper_text_en,
				}));
		const getSubCategories = (category) =>
			subCategories
				.filter((subCategory) => subCategory.parent_category_id === category.category_id)
				.map((subCategory) => ({
					key: subCategory.locale_key,
					name: subCategory.name_en,
					details: getDetails(subCategory),
				}));
		const amenities = categories.map((category) => ({
			key: category.locale_key,
			name: category.name_en,
			subCategories: getSubCategories(category),
		}));

		return amenities;
	}
}

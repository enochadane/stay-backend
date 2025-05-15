import { camelCase, isArray, isObject } from 'lodash';
import { ObjectId } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';
import { find as findTimeZone } from 'geo-tz';
import zipcode_to_timezone from 'zipcode-to-timezone';
import dayjs from '../dayjs';
import mongoose, { FilterQuery, isValidObjectId } from 'mongoose';
import { MongoId } from '../types';
import { AxiosResponse } from 'axios';
import { BusinessError } from '@/common/business-error';
import { Listing } from '@/inventory/listing/listing.schema';
import * as xml2js from 'xml2js';
import _ from 'lodash';
import { FilterDto } from '@/common/filter.dto';

export {
	find as _find,
	map as _map,
	isEmpty as _isEmpty,
	isString as _isString,
	isArray as _isArray,
	snakeCase as _snakeCase,
	sortBy as _sortBy,
	omit as _omit,
	pick as _pick,
	trim as _trim,
	toUpper as _toUpper,
	toLower as _toLower,
	isUndefined as _isUndefined,
	isObject as _isObject,
	omitBy as _omitBy,
	pickBy as _pickBy,
	filter as _filter,
	isBoolean as _isBoolean,
	toNumber as _toNumber,
	random as _random,
	split as _split,
	isNumber as _isNumber,
	camelCase as _camelCase,
	set as _set,
	isDate as _isDate,
	merge as _merge,
	flatMap as _flatMap,
	uniq as _uniq,
} from 'lodash';

export const _unTitle = () => `Untitled_${generateRandomString(4)}`;

export const generateRandomString = (size = 6): string => {
	const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
	let slug = '';

	for (let i = 0; i < size; i++) {
		slug += characters.charAt(Math.floor(Math.random() * characters.length));
	}

	return slug;
};

export const uuid = () => uuidv4();

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const serializeMongoIds = (instance: any) => {
	if (!instance) return instance;

	if (isArray(instance)) {
		for (let i = 0; i < instance.length; i++) {
			instance[i] = serializeMongoIds(instance[i]);
		}
		return instance;
	}

	if (instance instanceof ObjectId) {
		return instance.toString();
	}

	if (isObject(instance)) {
		for (const field in instance) {
			if (field === '_id') {
				if (!instance['id']) {
					instance['id'] = serializeMongoIds(instance[field]);
				}
				delete instance['_id'];
			} else {
				instance[field] = serializeMongoIds(instance[field]);
			}
		}
		return instance;
	}
	return instance;
};

export const camelCaseKeys = (instance: any) => {
	if (!instance) return instance;

	if (isArray(instance)) {
		for (let i = 0; i < instance.length; i++) {
			instance[i] = camelCaseKeys(instance[i]);
		}
		return instance;
	}

	if (isObject(instance)) {
		for (const key in instance) {
			instance[camelCase(key)] = camelCaseKeys(instance[key]);
			if (camelCase(key) !== key) {
				delete instance[key];
			}
		}
		return instance;
	}
	return instance;
};

export const getTimeZone = (location?: { latitude: number; longitude: number }, postalCode?: string) => {
	let timezone = 'UTC';
	if (location?.longitude && location?.latitude) {
		timezone = findTimeZone(location.latitude, location.longitude)[0];
	} else if (postalCode) {
		timezone = zipcode_to_timezone.lookup(postalCode);
	}
	const timezoneOffset = timezone ? dayjs().tz(timezone).utcOffset() : 0;

	return { timezone, timezoneOffset };
};

export const formatTime = (seconds: number) => {
	const hours = Math.floor(seconds / 3600) % 12;
	const minutes = Math.floor((seconds % 3600) / 60);
	const ampm = seconds >= 3600 * 12 ? 'PM' : 'AM';

	return `${hours}:${minutes} ${ampm}`;
};

export const getSecondsFromTime = (time: string) => {
	const [hours, minutes] = time?.split(':')?.map(Number);
	return hours * 3600 + minutes * 60;
};

export const getSLugFilter = (id: MongoId, slugField: string = 'slug') => {
	if (isValidObjectId(id)) {
		return { _id: new mongoose.Types.ObjectId(id) };
	}
	return { [slugField]: new RegExp(`^${id}$`, 'i') };
};

export const parseResponse = async (responsePromise: Promise<AxiosResponse>, isArray: boolean = false) => {
	let response: AxiosResponse,
		failed = false,
		error: any;
	try {
		response = await responsePromise;
	} catch (err) {
		failed = true;
		error = err.response?.data;
	}

	let data = response?.data;

	if (
		response?.headers?.['content-type']?.includes('application/xml') ||
		response?.headers?.['content-type']?.includes('text/xml')
	) {
		const parser = new xml2js.Parser({ mergeAttrs: true });
		data = await parser.parseStringPromise(data);
	}

	failed = failed || response.status !== 200 || !data || (isArray && data.length !== 0 && !data.length);

	if (failed) {
		const errorMessage = typeof error === 'object' ? JSON.stringify(error) : error;
		throw new BusinessError('INTERNAL_SERVER_ERROR', errorMessage, { error, data });
	}
	return camelCaseKeys(data);
};

export const getListingStreetAddress = (address: Listing['content']['location']['address']) => {
	return `${address.streetAddress}, ${address.city}, ${address.province}, ${address.postalCode}, ${address.country}`;
};

export const getFirstOfAllFields = (data: any, exclude: string[] = [], path?: string) => {
	if (isArray(data)) {
		return data.map((item) => getFirstOfAllFields(item, exclude, path));
	}
	if (isObject(data)) {
		const result: Record<string, any> = {};

		for (const key in data) {
			const fullPath = path ? `${path}.${key}` : key;
			const excluded = exclude.includes(fullPath);
			if (!isObject(data[key]) && !isArray(data[key])) {
				result[key] = _.cloneDeep(data[key]);
				continue;
			}
			if (excluded) {
				result[key] = _.cloneDeep(data[key]);
			} else if (isArray(data[key])) {
				result[key] = _.cloneDeep(data[key]?.[0]);
			}
			if (isArray(result[key])) {
				result[key] = result[key].map((item) => getFirstOfAllFields(item, exclude, fullPath));
			} else if (isObject(result[key])) {
				result[key] = getFirstOfAllFields(result[key], exclude, fullPath);
				try {
					const subKeys = Object.keys(result[key]);
					if (subKeys.length === 1) {
						let isPlural = subKeys[0] + 's' === key;
						isPlural = isPlural || key.slice(0, -2).includes(subKeys[0].slice(0, -1));
						if (isPlural) {
							if (isArray(result[key][subKeys[0]])) {
								result[key] = result[key][subKeys[0]];
							} else {
								const value = result[key][subKeys[0]];
								result[subKeys[0]] = value;
								delete result[key];
							}
						}
						if (isObject(result[key][subKeys[0]])) {
							const subSubKeys = Object.keys(result[key][subKeys[0]]);
							if (subSubKeys.length === 1 && subKeys[0] === 'text' && subSubKeys[0] === 'textValue') {
								result[key] = result[key].text.textValue;
							}
						}
					}
				} catch {}
			}
		}

		return result;
	}
	return data;
};

export const getSearchFilter = (searchTerm: string, fields = ['name']) => {
	if (!searchTerm) return null;
	if (!fields?.length) return null;
	const regex = { $regex: searchTerm, $options: 'i' };

	if (fields.length === 1) {
		return { [fields[0]]: regex };
	}
	return { $or: fields.map((field) => ({ [field]: regex })) };
};

export const andFilters = (...filters: FilterQuery<any>[]) => {
	const andFilter = { $and: [] };
	filters.forEach((filter) => {
		if (!_.isEmpty(filter)) andFilter.$and.push(filter);
	});
	if (andFilter.$and.length === 0) return {};
	if (andFilter.$and.length === 1) return andFilter.$and[0];
	return andFilter;
};

export const handleWhereSearchTerm = (where: { searchTerm?: string }, fields = ['name']) => {
	if (!where?.searchTerm) {
		if (_.isObject(where)) delete where.searchTerm;
		return where;
	}
	const searchTerm = where.searchTerm;
	const searchFilter = getSearchFilter(searchTerm, fields);
	if (_.isObject(where)) delete where.searchTerm;
	const mergedFilter = andFilters(where, searchFilter);
	return mergedFilter;
};

export const getPaginationPipeline = (query: FilterDto): mongoose.PipelineStage[] => {
	return [
		{ $sort: { [query.sort?.field || 'createdAt']: query.sort?.order || -1 } },
		{ $skip: query.skip || 0 },
		{ $limit: query.limit || 10 },
	];
};

export const DateStringRegex = /^20\d\d-(0|1)\d-[0-3]\d$/;

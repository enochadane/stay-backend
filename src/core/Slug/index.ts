import _ from 'lodash';

export const generateSlug = async (model, instance, options: string[]) => {
	if (!instance.slug) {
		const fields = options.length === 0 ? ['name'] : options;
		const baseSlug = await generateBaseSlug(instance, fields);
		const slug = await createUniqueSlug(model, baseSlug);
		return slug;
	} else {
		return instance.slug;
	}
};

const generateBaseSlug = async (instance, fields: string[]) => {
	let input = _.join(_.filter(_.map(fields, (field) => instance[field])), '_').toLowerCase();

	// removes all the special character except " - and _ "
	input = _.trim(
		input
			.split('')
			.filter((ch) => /[a-z0-9 _-]/.test(ch))
			.join(''),
		'- _',
	);

	//  snakeCase adds '_' in place of every character that is not a letter or a number
	let slug = _.snakeCase(input);

	slug = !slug || slug === '_' ? '0' : slug;

	// replace '_' with '-'
	slug = slug.replace(/_/g, '-');
	return slug;
};

const createUniqueSlug = async (model, baseSlug: string) => {
	const regex = baseSlug === '0' ? new RegExp('^([0-9]+)$') : new RegExp(`^${baseSlug}(-[0-9]+){0,2}$`);

	// like as in sql
	const similarInstances = await model.find({
		slug: regex,
	});
	if (!similarInstances.length) {
		return baseSlug;
	}
	let maxCount = 0;
	_.forEach(similarInstances, (similarInstance) => {
		const match = similarInstance.slug.match(regex);
		let count = 0;
		if (match[1]) {
			count = parseInt(match[1].replace('-', ''));
		}
		if (count > maxCount) {
			maxCount = count;
		}
	});
	return baseSlug + '-' + (maxCount + 1);
};

import fs from 'fs';
import csv from 'csv-parser';
import axios from 'axios';
import path from 'path';

// Function to delay execution
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Function to download a single image
async function downloadImage(url, filename, retry = 10) {
	try {
		const response = await axios({
			method: 'GET',
			url: url,
			responseType: 'stream',
		});

		const writer = fs.createWriteStream(filename);
		response.data.pipe(writer);

		return new Promise((resolve, reject) => {
			writer.on('finish', resolve);
			writer.on('error', reject);
		});
	} catch (error) {
		console.error(`Error downloading ${url}: ${error.message}`);
		if (retry > 0) {
			const waitTime = Math.floor((60 / retry) * 1000);
			console.log({ waitTime }, `Waiting ${waitTime}ms before retrying`);
			await delay(waitTime);
			return downloadImage(url, filename, retry - 1);
		}
	}
}

// Main function to process CSV and download images
async function processCSV(csvFilePath, outputDir) {
	// Create output directory if it doesn't exist
	if (!fs.existsSync(outputDir)) {
		fs.mkdirSync(outputDir, { recursive: true });
	}

	const urls = [];

	// Read CSV file and collect URLs
	await new Promise((resolve) => {
		fs.createReadStream(csvFilePath)
			.pipe(csv())
			.on('data', (row) => {
				// Assuming the CSV has a column named 'imageUrl'
				if (row.imageUrl) {
					urls.push(row.imageUrl);
				}
			})
			.on('end', resolve);
	});

	// Download images sequentially with delay
	for (let i = 0; i < urls.length; i++) {
		const url = urls[i];
		const filename = path.join(outputDir, `image_${i + 1}${path.extname(url)}`);

		console.log(`Downloading image ${i + 1} of ${urls.length}: ${url}`);

		await downloadImage(url, filename);

		if (i < urls.length - 1) {
			console.log('Waiting 10 seconds before next download...');
			await delay(0); // Wait 10 seconds
		}
	}

	console.log('All downloads completed!');
}

// Example usage
const csvFilePath = 'test-images.csv';
const outputDir = 'downloaded_images';

const main = async () => {
	for (let i = 0; i < 10; i++) {
		await processCSV(csvFilePath, outputDir).catch((error) => console.error('Error:', error));
	}
};

main();

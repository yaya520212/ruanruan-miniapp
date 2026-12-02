import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharpModulePath = process.env.WARM_CLOUD_SHARP_PATH;

if (!sharpModulePath) {
  throw new Error('WARM_CLOUD_SHARP_PATH must point to the installed sharp package');
}

const sharp = require(sharpModulePath);

const [cupInput, cloudInput, cupOutput, cloudOutput, previewOutput] = process.argv.slice(2);

if (!previewOutput) {
  throw new Error('Usage: node normalize-warm-cloud-assets.mjs <cup-input> <cloud-input> <cup-output> <cloud-output> <preview-output>');
}

const canvas = 1254;

async function trimAndResize(input, width) {
  const trimmed = await sharp(input).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return sharp(trimmed).resize({ width, withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
}

const cup = await trimAndResize(cupInput, 700);
const cloud = await trimAndResize(cloudInput, 430);

const cupLeft = Math.round((canvas - cup.info.width) / 2);
const cupTop = canvas - cup.info.height - 74;
const bowlCenterX = Math.round(canvas * 0.44);
const cloudLeft = Math.round(bowlCenterX - cloud.info.width / 2);
const cloudTop = 410;

const transparentCanvas = {
  create: {
    width: canvas,
    height: canvas,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
};

await sharp(transparentCanvas)
  .composite([{ input: cup.data, left: cupLeft, top: cupTop }])
  .png()
  .toFile(cupOutput);

await sharp(transparentCanvas)
  .composite([{ input: cloud.data, left: cloudLeft, top: cloudTop }])
  .png()
  .toFile(cloudOutput);

await sharp({
  create: {
    width: canvas,
    height: canvas,
    channels: 4,
    background: { r: 223, g: 247, b: 248, alpha: 1 },
  },
})
  .composite([
    { input: await sharp(cloudOutput).png().toBuffer(), left: 0, top: 0 },
    { input: await sharp(cupOutput).png().toBuffer(), left: 0, top: 0 },
  ])
  .png()
  .toFile(previewOutput);

process.stdout.write(JSON.stringify({
  canvas,
  cup: { width: cup.info.width, height: cup.info.height, left: cupLeft, top: cupTop },
  cloud: { width: cloud.info.width, height: cloud.info.height, left: cloudLeft, top: cloudTop },
}, null, 2));

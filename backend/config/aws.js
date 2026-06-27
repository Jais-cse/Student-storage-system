// No credentials hardcoded here.
// On EC2: the attached IAM Role provides credentials automatically.
// Locally: set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in your .env file.

import { S3Client } from "@aws-sdk/client-s3";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const REGION = process.env.AWS_REGION || "us-east-1";

export const s3Client = new S3Client({ region: REGION });

const dynamoBase = new DynamoDBClient({ region: REGION });
export const dynamoClient = DynamoDBDocumentClient.from(dynamoBase);

export const S3_BUCKET = process.env.S3_BUCKET_NAME;
export const DYNAMO_TABLE = process.env.DYNAMO_TABLE_NAME;

import { PutCommand, QueryCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import { dynamoClient, DYNAMO_TABLE } from "../config/aws.js";

/**
 * Save file metadata after a successful S3 upload.
 */
export async function saveFileMetadata({ fileId, userId, filename, size, mimeType }) {
  const item = {
    userId,                               // Partition key
    fileId,                               // Sort key
    filename,
    size,
    mimeType,
    s3Key: `${userId}/${fileId}-${filename}`,
    uploadedAt: new Date().toISOString(),
  };
  await dynamoClient.send(new PutCommand({ TableName: DYNAMO_TABLE, Item: item }));
  return item;
}

/**
 * List all files belonging to a user, newest first.
 */
export async function listUserFiles(userId) {
  const result = await dynamoClient.send(
    new QueryCommand({
      TableName: DYNAMO_TABLE,
      KeyConditionExpression: "userId = :uid",
      ExpressionAttributeValues: { ":uid": userId },
      ScanIndexForward: false, // newest first
    })
  );
  return result.Items || [];
}

/**
 * Remove a file's metadata record from DynamoDB.
 */
export async function deleteFileMetadata(userId, fileId) {
  await dynamoClient.send(
    new DeleteCommand({
      TableName: DYNAMO_TABLE,
      Key: { userId, fileId },
    })
  );
}

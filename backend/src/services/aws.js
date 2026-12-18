import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { CloudWatchClient, PutMetricDataCommand } from '@aws-sdk/client-cloudwatch';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';

const options = { maxAttempts: 2 };
const send = (client, command) => client.send(command, { abortSignal: AbortSignal.timeout(8000) });
export async function loadSecrets(env, client = new SSMClient(options)) {
  if (!env.QUEUEAI_SSM_PARAMETER) return;
  const { Parameter } = await send(client, new GetParameterCommand({ Name: env.QUEUEAI_SSM_PARAMETER, WithDecryption: true }));
  if (Parameter?.Type !== 'SecureString') throw Error('Expected SSM SecureString');
  const data = JSON.parse(Parameter.Value);
  for (const key of ['MONGO_URI','REDIS_URL','GEMINI_API_KEY','JWT_SECRET','ENCRYPTION_KEY','TWITTER_CLIENT_ID',
    'TWITTER_CLIENT_SECRET','METRICS_TOKEN','RAZORPAY_KEY_ID','RAZORPAY_KEY_SECRET','EMAIL_USER','EMAIL_PASS']) {
    if (typeof data[key] === 'string' && data[key]) env[key] = data[key];
  }
}

export async function telemetry(event, env = process.env, clients = {}) {
  const receipt = { postId: event.postId, status: event.status, elapsedMs: event.elapsedMs,
    attempt: event.attempt, errorCode: event.errorCode, recordedAt: new Date().toISOString() };
  const pending = [];
  if (env.QUEUEAI_RECEIPT_BUCKET) pending.push(send(clients.s3 || new S3Client(options), new PutObjectCommand({
    Bucket: env.QUEUEAI_RECEIPT_BUCKET, Key: 'receipts/' + receipt.postId + '/' + receipt.attempt + '.json',
    ServerSideEncryption: 'AES256', ContentType: 'application/json', Body: JSON.stringify(receipt)
  })));
  if (env.QUEUEAI_CLOUDWATCH === 'true') pending.push(send(clients.cloud || new CloudWatchClient(options),
    new PutMetricDataCommand({ Namespace: 'QueueAI', MetricData: [
      { MetricName: 'PublicationDuration', Unit: 'Milliseconds', Value: receipt.elapsedMs },
      { MetricName: 'Executions', Unit: 'Count', Value: 1, Dimensions: [{ Name: 'Outcome', Value: receipt.status }] }
    ] })));
  const results = await Promise.allSettled(pending);
  if (results.some(r => r.status === 'rejected')) console.warn('AWS telemetry delivery failed');
}

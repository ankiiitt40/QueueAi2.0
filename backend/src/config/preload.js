import 'dotenv/config';
if (process.env.QUEUEAI_SSM_PARAMETER) {
  const { loadSecrets } = await import('../services/aws.js');
  await loadSecrets(process.env);
}

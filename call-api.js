import { WOMClient, Metric } from '@wise-old-man/utils';

const url = 'https://api.wiseoldman.net/v2';

const client = new WOMClient({
  //userAgent: '@noxus1010', // identifies your bot to the API
  // apiKey: 'xxxx', // optional, only needed for higher rate limits
});

const options = {
  method: 'GET',
  headers: {
    'Accept': 'application/json'
    // 'Authorization': `Bearer ${process.env.API_KEY}` // For authenticated APIs
  }
};

try {
  // 2. Execute the HTTP request
  const newCompetition = await client.competitions.createCompetition({
    title: 'Test SOTW2',
    metrics: [Metric.SMITHING],
    startsAt: '2026-12-19T10:00:00.000Z',
    endsAt: '2026-12-26T10:00:00.000Z',
    groupId: 13004,
    participants: ['noxian_orc2']
  });
  //const response = await fetch(url, options);

  // 3. Check for HTTP-level errors (e.g., 404 or 500)
  // fetch() only rejects on network failure, not HTTP error statuses
  //if (!newCompetition.ok) {
  //  throw new Error(`HTTP error! Status: ${response.status}`);
  //}

  // 4. Parse the response body as JSON
  //const data = await newCompetition.verificationCode;
  console.log('Success:', newCompetition.verificationCode);
  console.log('Success:', newCompetition);

} catch (error) {
  // 5. Handle failures and exit with a non-zero code so npm knows it failed
  console.error('Request failed:', error.message);
  process.exit(1);
}
import 'dotenv/config';
import { scan } from '@sonar/scan';

await scan({
    serverUrl: process.env.SONAR_HOST_URL,
    token: process.env.SONAR_TOKEN,
});
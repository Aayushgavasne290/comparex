import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { App, cert, getApps, initializeApp } from 'firebase-admin/app';
import { DecodedIdToken, getAuth } from 'firebase-admin/auth';

const FIREBASE_APP_NAME = 'comparex-phone-auth';
const MAX_PHONE_AUTH_AGE_SECONDS = 15 * 60;

@Injectable()
export class FirebaseAuthService {
  private readonly logger = new Logger(FirebaseAuthService.name);
  private firebaseApp: App | null = null;

  constructor(private readonly configService: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(this.configService.get<string>('FIREBASE_PROJECT_ID')?.trim());
  }

  async verifyPhoneIdToken(
    idToken: string | undefined,
    expectedPhoneNumber: string,
  ): Promise<string> {
    const trimmedToken = idToken?.trim();
    if (!trimmedToken) {
      throw new BadRequestException(
        'Phone verification token is missing. Please verify the SMS OTP first.',
      );
    }

    const app = this.getOrInitApp();

    let decoded: DecodedIdToken;
    try {
      decoded = await getAuth(app).verifyIdToken(trimmedToken, true);
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      this.logger.warn(
        `Firebase phone ID token verification failed${code ? ` (${code})` : ''}.`,
      );
      if (code === 'auth/id-token-expired' || code === 'auth/id-token-revoked') {
        throw new BadRequestException(
          'Your SMS verification session expired. Please request a fresh OTP.',
        );
      }
      throw new BadRequestException(
        'Invalid or expired SMS verification token. Please verify the OTP again.',
      );
    }

    if (typeof decoded.auth_time === 'number') {
      const ageSeconds = Math.floor(Date.now() / 1000) - decoded.auth_time;
      if (ageSeconds > MAX_PHONE_AUTH_AGE_SECONDS) {
        throw new BadRequestException(
          'Your SMS verification has timed out. Please request a new OTP.',
        );
      }
    }

    const verifiedPhone = decoded.phone_number?.trim();
    if (!verifiedPhone) {
      throw new BadRequestException(
        'Verified token does not include a mobile number.',
      );
    }

    if (verifiedPhone !== expectedPhoneNumber) {
      throw new BadRequestException(
        'Verified mobile number does not match the submitted mobile number.',
      );
    }

    return verifiedPhone;
  }

  private getOrInitApp(): App {
    if (this.firebaseApp) {
      return this.firebaseApp;
    }

    const existing = getApps().find((app) => app.name === FIREBASE_APP_NAME);
    if (existing) {
      this.firebaseApp = existing;
      return existing;
    }

    const projectId = this.configService.get<string>('FIREBASE_PROJECT_ID')?.trim();
    if (!projectId) {
      throw new ServiceUnavailableException(
        'Firebase Phone Authentication is not configured. Set FIREBASE_PROJECT_ID in backend/.env.',
      );
    }

    const clientEmail = this.configService
      .get<string>('FIREBASE_CLIENT_EMAIL')
      ?.trim();
    const rawPrivateKey = this.configService.get<string>('FIREBASE_PRIVATE_KEY');

    if (clientEmail && rawPrivateKey) {
      const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
      this.firebaseApp = initializeApp(
        {
          credential: cert({
            projectId,
            clientEmail,
            privateKey,
          }),
          projectId,
        },
        FIREBASE_APP_NAME,
      );
    } else {
      // verifyIdToken validates token signatures using Google's public JWKS keys for this projectId.
      this.firebaseApp = initializeApp({ projectId }, FIREBASE_APP_NAME);
    }

    return this.firebaseApp;
  }
}

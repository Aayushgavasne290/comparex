export interface SendSmsOtpPayload {
  to: string;
  code: string;
  purposeLabel: string;
  expiresInMinutes: number;
}

export const SMS_PROVIDER = Symbol('SMS_PROVIDER');

export interface SmsProvider {
  sendOtp(payload: SendSmsOtpPayload): Promise<void>;
}

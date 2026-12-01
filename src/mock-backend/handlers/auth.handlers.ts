/** Auth handlers (04 §1). The refresh token travels in the mock cookie jar, never in JSON. */
import { json, type HandlerMap } from './types';
import * as auth from '../services/auth.service';
import { acceptTerms, meResponse } from '../services/me.service';

export const authHandlers: HandlerMap = {
  authCaptcha: async ({ db, env }) => {
    const { response, answer } = await auth.issueCaptcha(db);
    env.onCaptchaIssued?.(answer);
    return json(response);
  },
  authLogin: async ({ db, body, env }) => {
    const { response, refreshToken } = await auth.login(db, body);
    env.cookieJar.set(refreshToken);
    return json(response);
  },
  authRefresh: async ({ db, env }) => {
    try {
      const { response, refreshToken } = await auth.refresh(db, env.cookieJar.get());
      env.cookieJar.set(refreshToken);
      return json(response);
    } catch (error) {
      env.cookieJar.clear();
      throw error;
    }
  },
  authLogout: async ({ db, env }) => {
    await auth.logout(db, env.cookieJar.get(), null);
    env.cookieJar.clear();
    return json(null);
  },
  authMe: async ({ db, auth: ctx }) => json(await meResponse(db, ctx)),
  authAcceptTerms: async ({ db, auth: ctx }) => json(await acceptTerms(db, ctx)),
};

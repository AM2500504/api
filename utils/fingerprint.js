const crypto = require('crypto');
const dotenv = require('dotenv');
dotenv.config();

// token binding only runs when FEATURE_TOKEN_BINDING=true in .env
const isTokenBindingEnabled = () => process.env.FEATURE_TOKEN_BINDING === 'true';

// websites allowed to call the api, e.g. "http://a.com,http://b.com" becomes a list
const getAllowedOrigins = () => {
    return (process.env.ALLOWED_ORIGINS || 'http://127.0.0.1:5500')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
}

// turns browser + ip + website into one hash, or null if the website is not allowed
const getFingerprint = (req) => {
    const ua = req.headers['user-agent'] || '';
    const ip = req.ip || '';
    const origin = req.headers.origin;

    if (!origin || !getAllowedOrigins().includes(origin)){
        return null;
    }

    // HMAC = hash mixed with our secret, so nobody can fake it without the secret
    return crypto
        .createHmac('sha256', process.env.JWT_SECRET)
        .update(ua + '|' + ip + '|' + origin)
        .digest('hex');
}

// timingSafeEqual takes the same time for any input, so attackers can't guess by timing
const fingerprintMatches = (a, b) => {
    if (!a || !b || a.length !== b.length){
        return false;
    }

    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

module.exports = {
    isTokenBindingEnabled,
    getFingerprint,
    fingerprintMatches,
    getAllowedOrigins
}

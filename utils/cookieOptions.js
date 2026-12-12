// Cookie settings shared by login, register and logout
// clearCookie needs the same settings as cookie or the browser keeps it
const getCookieOptions = () => {
    const isProd = process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true';

    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax'
    };
};

module.exports = getCookieOptions;

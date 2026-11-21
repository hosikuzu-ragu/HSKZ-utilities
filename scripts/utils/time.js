// @ts-check

const getJST = (date = new Date()) => new Date(date.getTime() + 9 * 60 * 60 * 1000)

/**
 * @param {string} formatStr 
 * @param {Date} date 
 */
const formatDate = (formatStr, date = new Date()) => {
    const jst = getJST(date)
    /**@param {number} n */
    const pad = (n, len = 2) => String(n).padStart(len, "0")
    /**@type {Record<string, string>} */
    const tokens = {
        YYYY: String(jst.getUTCFullYear()),
        YY: String(jst.getUTCFullYear()).slice(-2),
        MM: pad(jst.getUTCMonth() + 1),
        M: String(jst.getUTCMonth() + 1),
        DD: pad(jst.getUTCDate()),
        D: String(jst.getUTCDate()),
        HH: pad(jst.getUTCHours()),
        H: String(jst.getUTCHours()),
        mm: pad(jst.getUTCMinutes()),
        m: String(jst.getUTCMinutes()),
        ss: pad(jst.getUTCSeconds()),
        s: String(jst.getUTCSeconds()),
        SSS: pad(jst.getUTCMilliseconds(), 3),
    }
    const pattern = /YYYY|YY|MM|M|DD|D|HH|H|mm|m|ss|s|SSS/g;
    return formatStr.replace(pattern, (match) => tokens[match]);
}
const getStandardFormatedDate = formatDate.bind(null, "YYYY/MM/DD HH:mm:ss.SSS")
const getStandardFormatedTime = formatDate.bind(null, "HH:mm:ss")

export {
    getJST,
    formatDate,
    getStandardFormatedDate,
    getStandardFormatedTime,
}
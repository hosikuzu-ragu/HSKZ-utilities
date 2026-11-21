//@ts-check

const _Utils = class {

  /**
   * @param {number} rad 
   * @returns {number}
   */
  static radToDig(rad) {
    return rad * 180 / Math.PI
  }

  /**
   * @param {number} dig 
   * @returns {number}
   */
  static digToRad(dig) {
    return dig * Math.PI / 180
  }

  /**
   * @param {number} value 
   * @param {number} min 
   * @param {number} max 
   * @returns {number} 
   */
  static clamp(value, min, max) {
    if (min > max) throw new Error('clamp: min must be <= max')
    return value < min ? min : (value > max ? max : value)
  }

}
export const _Math_Utils = _Utils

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

  /**
   * 線形補間
   * @param {number} a 
   * @param {number} b 
   * @param {number} t 
   * @returns {number} 
   */
  static lerp(a, b, t) {
    return a + (b - a) * t
  }

}
export const _Math_Utils = _Utils

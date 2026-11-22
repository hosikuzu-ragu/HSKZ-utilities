//@ts-check

import { _Math_Utils } from "./_Utils.js"

/** @typedef {import("@minecraft/server").Vector2} Vector2 */
/** @typedef {Readonly<Vector2>} ReadonlyVector2 */

const warnPrefix = 'HKlibs.Math.Vector2.'

const _Vector2 = class {

  /** @readonly @type {ReadonlyVector2} */
  static NEGATIVE_ONE = Object.freeze({ x: -1, y: -1 })
  /** @readonly @type {ReadonlyVector2} */
  static ZERO = Object.freeze({ x: 0, y: 0 })
  /** @readonly @type {ReadonlyVector2} */
  static ONE = Object.freeze({ x: 1, y: 1 })
  /** @readonly @type {ReadonlyVector2} */
  static #_Infinity = Object.freeze({ x: Infinity, y: Infinity })

  /**
   * @param {number} x
   * @param {number} y
   * @returns {Vector2}
   */
  static create(x, y) {
    return { x, y }
  }

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @returns {boolean}
   */
  static equals(v1, v2) {
    return v1.x === v2.x && v1.y === v2.y
  }

  /**
   * @param {ReadonlyVector2} v
   * @param {{decimals?: number, delimiter?: string}} [options]
   * @returns {string}
   */
  static toString(v, options) {
    const decimals = options?.decimals ?? 2
    const str = [v.x.toFixed(decimals), v.y.toFixed(decimals)]
    return str.join(options?.delimiter ?? ", ")
  }

  // === calculation ===

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @returns {Vector2}
   */
  static add(v1, v2) {
    return { x: v1.x + v2.x, y: v1.y + v2.y }
  }

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @returns {Vector2}
   */
  static sub(v1, v2) {
    return { x: v1.x - v2.x, y: v1.y - v2.y }
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {Vector2}
   */
  static inverse(v) {
    return { x: -v.x, y: -v.y }
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {Vector2}
   */
  static normalize(v) {
    const length = this.length(v)
    if (length === 0) {
      console.warn(warnPrefix + 'normalize: zero length vector - returning zero vector')
      return { ...this.ZERO }
    }
    const inv = 1 / length
    return { x: v.x * inv, y: v.y * inv }
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {number}
   */
  static lengthSquared(v) {
    return v.x ** 2 + v.y ** 2
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {number}
   */
  static length(v) {
    return Math.sqrt(this.lengthSquared(v))
  }

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @returns {number}
   */
  static distanceSquared(v1, v2) {
    return this.lengthSquared(this.sub(v1, v2))
  }

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @returns {number}
   */
  static distance(v1, v2) {
    return this.length(this.sub(v1, v2))
  }

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @returns {number} radian
   */
  static angle(v1, v2) {
    const denominator = Math.sqrt(this.lengthSquared(v1) * this.lengthSquared(v2))
    if (denominator === 0) {
      console.warn(warnPrefix + "angle: zero length vectors - returning infinity")
      return Infinity
    }
    return Math.acos(_Math_Utils.clamp(this.dot(v1, v2) / denominator, -1, 1))
  }

  /**
   * @param {ReadonlyVector2} v
   * @param {number} rad
   * @returns {Vector2}
   */
  static rotate(v, rad) {
    const c = Math.cos(rad), s = Math.sin(rad)
    return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }
  }

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @returns {number}
   */
  static dot(v1, v2) {
    return v1.x * v2.x + v1.y * v2.y
  }

  /**
   * @param {ReadonlyVector2} v1
   * @param {ReadonlyVector2} v2
   * @param {number} t
   * @returns {Vector2}
   */
  static lerp(v1, v2, t) {
    return {
      x: _Math_Utils.lerp(v1.x, v2.x, t),
      y: _Math_Utils.lerp(v1.y, v2.y, t)
    }
  }

  /**
   * @param {ReadonlyVector2} v
   * @param {ReadonlyVector2} min
   * @param {ReadonlyVector2} max
   * @returns {Vector2}
   */
  static clamp(v, min, max) {
    return {
      x: _Math_Utils.clamp(v.x, min.x, max.x),
      y: _Math_Utils.clamp(v.y, min.y, max.y)
    }
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {Vector2}
   */
  static abs(v) {
    return { x: Math.abs(v.x), y: Math.abs(v.y) }
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {Vector2}
   */
  static floor(v) {
    return { x: Math.floor(v.x), y: Math.floor(v.y) }
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {Vector2}
   */
  static ceil(v) {
    return { x: Math.ceil(v.x), y: Math.ceil(v.y) }
  }

  /**
   * @param {ReadonlyVector2} v
   * @returns {Vector2}
   */
  static round(v) {
    return { x: Math.round(v.x), y: Math.round(v.y) }
  }

  // === scalar ===

  /**
   * @param {ReadonlyVector2} v
   * @param {number} s
   * @returns {Vector2}
   */
  static addScalar(v, s) {
    return { x: v.x + s, y: v.y + s }
  }

  /**
   * @param {ReadonlyVector2} v
   * @param {number} s
   * @returns {Vector2}
   */
  static subScalar(v, s) {
    return { x: v.x - s, y: v.y - s }
  }

  /**
   * @param {ReadonlyVector2} v
   * @param {number} s
   * @returns {Vector2}
   */
  static multiplyScalar(v, s) {
    return { x: v.x * s, y: v.y * s }
  }

  /**
   * @param {ReadonlyVector2} v
   * @param {number} s
   * @returns {Vector2}
   */
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(warnPrefix + 'divideScalar: division by zero - returning infinite components')
      return { ...this.#_Infinity }
    }
    const inv = 1 / s
    return { x: v.x * inv, y: v.y * inv }
  }

}
export const vec2utils = _Vector2

//@ts-check

import { _Math_Utils } from "./_Utils.js"

const warnPrefix = 'HKlibs.Math.Vector2.'

const _Vector2 = class {

  static MINUS_ONE = { x: -1, y: -1 }
  static ZERO = { x: 0, y: 0 }
  static ONE = { x: 1, y: 1 }
  static #_Infinity = { x: Infinity, y: Infinity }

  /**
   * @param {number} x
   * @param {number} y
   * @returns {import("@minecraft/server").Vector2}
   */
  static create = (x, y) => {
    return { x: x, y: y }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v1
   * @param {import("@minecraft/server").Vector2} v2
   * @returns {Boolean}
   */
  static equals(v1, v2) {
    return (v1.x === v2.x && v1.y === v2.y)
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @param {{decimals?: number, delimiter?: string}} [options]
   */
  static toString(v, options) {
    const decimals = options?.decimals ?? 2
    const str = [v.x.toFixed(decimals), v.y.toFixed(decimals)]
    return str.join(options?.delimiter ?? ", ")
  }

  // === calculation ===

  /**
   * @param {import("@minecraft/server").Vector2} v1
   * @param {import("@minecraft/server").Vector2} v2
   * @returns {import("@minecraft/server").Vector2}
   */
  static add(v1, v2) {
    return { x: v1.x + v2.x, y: v1.y + v2.y }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v1
   * @param {import("@minecraft/server").Vector2} v2
   * @returns {import("@minecraft/server").Vector2}
   */
  static sub(v1, v2) {
    return { x: v1.x - v2.x, y: v1.y - v2.y }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @returns {import("@minecraft/server").Vector2}
   */
  static inverse(v) {
    return { x: -v.x, y: -v.y }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @returns {import("@minecraft/server").Vector2}
   */
  static normalize(v) {
    const length = this.length(v)
    return { x: v.x / length, y: v.y / length }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @returns {number}
   */
  static lengthSquared(v) {
    return v.x ** 2 + v.y ** 2
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @returns {number}
   */
  static length(v) {
    return Math.sqrt(this.lengthSquared(v))
  }

  /**
   * @param {import("@minecraft/server").Vector2} v1
   * @param {import("@minecraft/server").Vector2} v2
   * @returns {number}
   */
  static distanceSquared(v1, v2) {
    return this.lengthSquared(this.sub(v1, v2))
  }

  /**
   * @param {import("@minecraft/server").Vector2} v1
   * @param {import("@minecraft/server").Vector2} v2
   * @returns {number}
   */
  static distance(v1, v2) {
    return this.length(this.sub(v1, v2))
  }

  /**
   * @param {import("@minecraft/server").Vector2} v1
   * @param {import("@minecraft/server").Vector2} v2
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
   * @param {import("@minecraft/server").Vector2} v1
   * @param {import("@minecraft/server").Vector2} v2
   * @returns {number}
   */
  static dot(v1, v2) {
    return v1.x * v2.x + v1.y * v2.y
  }

  // === scalar ===

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @param {number} s
   * @returns {import("@minecraft/server").Vector2}
   */
  static addScalar(v, s) {
    return { x: v.x + s, y: v.y + s }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @param {number} s
   * @returns {import("@minecraft/server").Vector2}
   */
  static subScalar(v, s) {
    return { x: v.x - s, y: v.y - s }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @param {number} s
   * @returns {import("@minecraft/server").Vector2}
   */
  static multiplyScalar(v, s) {
    return { x: v.x * s, y: v.y * s }
  }

  /**
   * @param {import("@minecraft/server").Vector2} v
   * @param {number} s
   * @returns {import("@minecraft/server").Vector2}
   */
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(warnPrefix + 'divideScalar: division by zero — returning infinite components')
      return this.#_Infinity
    }
    const inv = 1 / s
    return { x: v.x * inv, y: v.y * inv }
  }

}
export const vec2utils = _Vector2

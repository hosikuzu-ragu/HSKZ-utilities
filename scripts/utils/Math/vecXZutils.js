//@ts-check

import { _Math_Utils } from "./_Utils.js"

const warnPrefix = 'HKlibs.Math.VectorXZ.'

const _VectorXZ = class {

  static MINUS_ONE = { x: -1, z: -1 }
  static ZERO = { x: 0, z: 0 }
  static ONE = { x: 1, z: 1 }
  static #_Infinity = { x: Infinity, z: Infinity }

  /**
   * @param {number} x
   * @param {number} z
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static create = (x, z) => {
    return { x: x, z: z }
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v1 
   * @param {import("@minecraft/server").VectorXZ} v2 
   * @returns {Boolean}
   */
  static equals(v1, v2) {
    return v1.x === v2.x && v1.z === v2.z
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v
   * @param {{decimals?: number, delimiter?: string}} [options]
   */
  static toString(v, options) {
    const decimals = options?.decimals ?? 2
    const str = [v.x.toFixed(decimals), v.z.toFixed(decimals)]
    return str.join(options?.delimiter ?? ", ")
  }

  // === calculation ===

  /**
   * @param {import("@minecraft/server").VectorXZ} v1 
   * @param {import("@minecraft/server").VectorXZ} v2 
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static add(v1, v2) {
    return { x: v1.x + v2.x, z: v1.z + v2.z }
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v1 
   * @param {import("@minecraft/server").VectorXZ} v2 
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static sub(v1, v2) {
    return { x: v1.x - v2.x, z: v1.z - v2.z }
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static inverse(v) {
    return { x: -v.x, z: -v.z }
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static normalize(v) {
    const length = this.length(v)
    return { x: v.x / length, z: v.z / length }
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v
   * @returns {number}
   */
  static lengthSquared(v) {
    return v.x ** 2 + v.z ** 2
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v
   * @returns {number}
   */
  static length(v) {
    return Math.sqrt(this.lengthSquared(v))
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v1 
   * @param {import("@minecraft/server").VectorXZ} v2 
   * @returns {number}
   */
  static distanceSquared(v1, v2) {
    return this.lengthSquared(this.sub(v1, v2))
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v1 
   * @param {import("@minecraft/server").VectorXZ} v2 
   * @returns {number}
   */
  static distance(v1, v2) {
    return this.length(this.sub(v1, v2))
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v1 
   * @param {import("@minecraft/server").VectorXZ} v2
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
   * @param {import("@minecraft/server").VectorXZ} v1 
   * @param {import("@minecraft/server").VectorXZ} v2 
   * @returns {number}
   */
  static dot(v1, v2) {
    return v1.x * v2.x + v1.x * v2.z
  }

  // === scalar ===

  /**
   * @param {import("@minecraft/server").VectorXZ} v 
   * @param {number} s 
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static addScalar(v, s) {
    return { x: v.x + s, z: v.z + s }
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v 
   * @param {number} s 
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static subScalar(v, s) {
    return { x: v.x - s, z: v.z - s }
  }

  /**
   * 
   * @param {import("@minecraft/server").VectorXZ} v 
   * @param {number} s 
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static multiplyScalar(v, s) {
    return { x: v.x * s, z: v.z * s }
  }

  /**
   * @param {import("@minecraft/server").VectorXZ} v 
   * @param {number} s 
   * @returns {import("@minecraft/server").VectorXZ}
   */
  static divideScalar(v, s) {
    if (s === 0) {
      console.warn(warnPrefix + 'divideScalar: division by zero — returning infinite components')
      return this.#_Infinity
    }
    const inv = 1 / s
    return { x: v.x * inv, z: v.z * inv }
  }

}
export const vecXZutils = _VectorXZ

import { describe, it, expect } from 'vitest'
import { runnerWebglArgs } from './runner.js'

/**
 * The runner's software WebGL (ADR 002, phase 4): on by default — decided with
 * the user — and off with one variable, which must stay exactly `0`.
 */
describe('the runner and SwiftShader', () => {
  it('lets Chrome fall back to software WebGL when the machine has no GPU', () => {
    expect(runnerWebglArgs({})).toEqual(['--enable-unsafe-swiftshader'])
  })

  it('never FORCES it: a machine with a GPU keeps its GPU', () => {
    expect(runnerWebglArgs({}).join(' ')).not.toMatch(/use-angle|use-gl/)
  })

  it('is switched off by MOCKY_RUNNER_SWIFTSHADER=0, and by nothing vaguer', () => {
    expect(runnerWebglArgs({ MOCKY_RUNNER_SWIFTSHADER: '0' })).toEqual([])
    expect(runnerWebglArgs({ MOCKY_RUNNER_SWIFTSHADER: 'no' })).toEqual(['--enable-unsafe-swiftshader'])
  })
})

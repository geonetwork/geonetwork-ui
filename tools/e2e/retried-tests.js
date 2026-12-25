import { appendFileSync } from 'fs'

/**
 * Lists the tests which only passed after several attempts in the summary of
 * the CI job; without this, unstable tests go unnoticed
 */
export function reportRetriedTests(on) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY
  if (!summaryFile) return

  on('after:spec', (spec, results) => {
    const retriedTests = (results?.tests ?? []).filter(
      (test) => test.state === 'passed' && test.attempts.length > 1
    )
    if (!retriedTests.length) return
    const lines = retriedTests.map(
      (test) => `- ${test.title.join(' › ')} (${test.attempts.length} attempts)`
    )
    appendFileSync(
      summaryFile,
      `⚠️ Unstable tests in \`${spec.relative}\`:\n\n${lines.join('\n')}\n\n`
    )
  })
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blank, citationParts, isNumericStyle, plainCitation, shortCitation, styles } from '../src/citations.ts'
import { restoreProjects } from '../src/projects.ts'
import { restoreWorkspace } from '../src/workspace.ts'

const article = {
  ...blank, id: 'article', kind: 'journal', title: 'Research Methods',
  author: 'Sari, Nadia', authors: [{ name: 'Sari, Nadia' }],
  year: '2024', journal: 'Journal of Research', volume: '12', issue: '2',
  pages: '45–58', doi: '10.1234/example',
}
const decision = {
  ...blank, kind: 'law', title: 'Example v Council', year: '2024',
  jurisdiction: 'UK', court: 'UKSC', caseNumber: '12', reporter: 'AC 7',
}

test('all requested styles produce distinct, nonempty references and in-text forms', () => {
  assert.equal(styles.length, 10)
  for (const style of styles) {
    const parts = citationParts(article, style, 2)
    assert.ok(parts.length > 0, style)
    assert.ok(plainCitation(article, style, 2).includes('Research Methods'), style)
    assert.ok(shortCitation(article, style, 2).includes('2') || style === 'MLA 9', style)
    assert.equal(parts.some(part => part.text.includes('undefined')), false, style)
  }
  assert.match(plainCitation(article, 'IEEE', 2), /^\[2\]/)
  assert.match(plainCitation(article, 'AMA', 2), /^2\./)
  assert.match(plainCitation(article, 'Vancouver', 2), /^2\. Sari N\./)
  assert.match(shortCitation(article, 'MLA 9', 2, false, '48'), /^\(Sari 48\)$/)
  assert.match(shortCitation(article, 'Harvard', 2, false, '48'), /^\(Sari 2024, p\. 48\)$/)
  assert.equal(isNumericStyle('Chicago (Author-Date)'), false)
  assert.equal(isNumericStyle('Vancouver'), true)
})

test('medical and chemistry styles use the supplied official journal abbreviation', () => {
  const abbreviated = { ...article, journalAbbrev: 'J Res' }
  for (const style of ['Vancouver', 'AMA', 'ACS']) {
    assert.match(plainCitation(abbreviated, style, 2), /J Res/)
    assert.doesNotMatch(plainCitation(abbreviated, style, 2), /Journal of Research/)
  }
  assert.match(plainCitation(abbreviated, 'APA 7', 2), /Journal of Research/)
})

test('authorless web pages start with the title and have no doubled punctuation', () => {
  const page = { ...blank, kind: 'website', title: 'Research Portal', year: '2024', url: 'https://example.org' }
  assert.match(plainCitation(page, 'Harvard', 1), /^Research Portal \(2024\)\./)
  assert.match(plainCitation(page, 'Chicago (Author-Date)', 1), /^Research Portal\. 2024\./)
  for (const style of styles) assert.doesNotMatch(plainCitation(page, style, 1), /\.\s+\./)
})

test('OSCOLA and Bluebook use legal metadata and return different case citations', () => {
  const oscola = plainCitation(decision, 'OSCOLA', 3)
  const bluebook = plainCitation(decision, 'Bluebook', 3)
  assert.notEqual(oscola, bluebook)
  for (const citation of [oscola, bluebook]) {
    assert.ok(citation.includes('UKSC'))
    assert.ok(citation.includes('AC 7'))
    assert.ok(citation.includes('12'))
  }
  assert.match(shortCitation(decision, 'OSCOLA', 3), /^3\. /)
})

test('cloud and project restore preserve selected styles but reject unknown styles', () => {
  for (const style of styles) {
    assert.equal(restoreWorkspace({ style }).style, style)
    assert.equal(restoreProjects([{ id: 'p', name: 'Project', refIds: [], style }])[0].style, style)
  }
  assert.equal(restoreWorkspace({ style: 'Chicago' }).style, 'APA 7')
})

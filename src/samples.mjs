const book = (title, subtitle, cells) => ({ version: 2, name: 'main', title, subtitle, cells })
const deploy = (unlock = '0') => ({ kind: 'fixture', id: 'deploy', title: 'Deploy vault', unlock })
const call = (id, title, after, method, amount = '0', actor = 'Alice') => ({
  kind: 'call',
  id,
  title,
  after,
  method,
  actor,
  amount,
})
const check = (id, title, after, expected) => ({ kind: 'expect', id, title, after, operator: '=', expected })
const chart = (...sources) => ({ kind: 'plot', id: 'curve', title: 'Vault balance', sources })
const note = (text) => ({ kind: 'markdown', id: 'lesson', title: 'Try it yourself', text })
export const vault = book(
  'Vault mechanics',
  'Trace deposits and withdrawals through a simple vault, then verify the final balance.',
  [
    deploy(),
    call('first', 'Initial deposit', 'deploy', 'deposit', '1000'),
    call('topup', 'Second deposit', 'first', 'deposit', '500'),
    call('exit', 'Withdraw funds', 'topup', 'withdraw', '250'),
    call('final', 'Read final balance', 'exit', 'total'),
    check('check', 'Check final balance', 'final', '1250'),
    chart('first', 'topup', 'exit'),
    note(
      '**Exercise**\nChange the initial deposit to `1500`. Fork at “Withdraw funds” and find the withdrawal that restores the original final balance. Keep the assertion fixed.',
    ),
  ],
)
export const timed = book(
  'Time-locked vault',
  'Advance a local clock and find the earliest moment a withdrawal can succeed.',
  [
    deploy('3600'),
    call('stake', 'Fund the vault', 'deploy', 'deposit', '850'),
    { id: 'clock', kind: 'time', title: 'Wait one hour', after: 'stake', seconds: '3600' },
    call('release', 'Release the deposit', 'clock', 'withdraw', '600'),
    call('rest', 'Read vault balance', 'release', 'total'),
    check('expected', 'Check remaining units', 'rest', '250'),
    chart('stake', 'clock', 'release'),
    note(
      '**Exercise**\nChange the wait to `3599` seconds. Inspect the revert and its blocked descendants. Fork and restore the shortest successful delay. The clock starts at zero and only advances through time cells.',
    ),
  ],
)
export const shared = book(
  'Shared balances',
  'Follow two depositors in one vault and compare their balances with the shared total.',
  [
    deploy(),
    call('alice', 'Alice deposits', 'deploy', 'deposit', '700'),
    call('bob', 'Bob deposits', 'alice', 'deposit', '800', 'Bob'),
    call('more', 'Alice tops up', 'bob', 'deposit', '200'),
    call('exit', 'Bob withdraws', 'more', 'withdraw', '450', 'Bob'),
    call('left', 'Alice’s balance', 'exit', 'balance'),
    call('right', 'Bob’s balance', 'exit', 'balance', '0', 'Bob'),
    call('all', 'Combined balance', 'exit', 'total'),
    check('a', 'Check Alice', 'left', '900'),
    check('b', 'Check Bob', 'right', '350'),
    check('sum', 'Check the total', 'all', '1250'),
    chart('alice', 'bob', 'more', 'exit'),
    note(
      '**Exercise**\nHave Alice withdraw instead of Bob. Which checks still pass? Update the individual expectations on a fork. The line shows vault totals after each transaction.',
    ),
  ],
)
export const samples = [vault, timed, shared]

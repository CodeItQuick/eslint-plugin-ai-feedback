// Fixture for no-same-name-helper: trivia-dota-2/frontend/test/features/lessons/boss-fight.test.ts:8, with its types removed.
const question = (n) => ({
  claimId: `p-${n}`,
  setup: `Setup ${n}.`,
  question: `Question ${n}?`,
  options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
  answer: 1,
  explanation: `Because ${n}.`,
});

const answer = async (wrapper, option) => {
  await wrapper.findAll('.boss-option')[option].trigger('click');
};

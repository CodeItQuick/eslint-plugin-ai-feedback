// Fixture for require-assertion: a support helper that asserts, and one that does not.
export async function login(page) {
    await page.goto('/login');
    await expect(page.getByRole('heading')).toHaveText('Welcome');
}

export const openHome = async page => {
    await page.goto('/');
};

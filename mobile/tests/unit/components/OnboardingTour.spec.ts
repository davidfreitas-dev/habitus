import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import OnboardingTour from '@/components/features/onboarding/OnboardingTour.vue';
import type { OnboardingStepEntity } from '@/types/onboarding';

const mockIsStepSeen = vi.fn();
const mockMarkStepSeen = vi.fn();

vi.mock('@/composables/useOnboarding', () => ({
  useOnboarding: () => ({
    isStepSeen: mockIsStepSeen,
    markStepSeen: mockMarkStepSeen,
  }),
}));

vi.mock('@ionic/vue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@ionic/vue')>();
  return {
    ...actual,
    useBackButton: vi.fn(),
  };
});

describe('OnboardingTour.vue', () => {
  const steps: OnboardingStepEntity[] = [
    {
      attachTo: { element: '#target-one' },
      content: { title: 'Passo 1', description: 'Descrição 1' },
      options: { popper: { placement: 'bottom' } },
    },
    {
      attachTo: { element: '#target-two' },
      content: { title: 'Passo 2', description: 'Descrição 2' },
      options: { popper: { placement: 'top' } },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockIsStepSeen.mockResolvedValue(false);
    document.body.innerHTML = `
      <div id="target-one">Alvo 1</div>
      <div id="target-two">Alvo 2</div>
      <div class="ion-page-hidden"><div id="hidden-target">Oculto</div></div>
    `;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('starts tour with SVG spotlight when not yet seen and target is visible', async () => {
    const wrapper = mount(OnboardingTour, {
      props: { stepKey: 'home', steps },
      global: { stubs: { Teleport: true } },
    });

    await wrapper.vm.startIfNotSeen();
    await flushPromises();

    expect(wrapper.find('.hb-tutorial').exists()).toBe(true);
    expect(wrapper.find('svg.hb-tutorial__scrim mask').exists()).toBe(true);
    expect(wrapper.find('.hb-tutorial__title').text()).toBe('Passo 1');
    expect(wrapper.find('.hb-tutorial__counter').text()).toBe('1 de 2');
  });

  it('ignores targets inside .ion-page-hidden', async () => {
    const hiddenOnlySteps: OnboardingStepEntity[] = [
      {
        attachTo: { element: '#hidden-target' },
        content: { title: 'Oculto', description: 'Não deve abrir' },
      },
    ];

    const wrapper = mount(OnboardingTour, {
      props: { stepKey: 'home', steps: hiddenOnlySteps },
      global: { stubs: { Teleport: true } },
    });

    await wrapper.vm.startIfNotSeen();
    await flushPromises();

    expect(wrapper.find('.hb-tutorial').exists()).toBe(false);
  });

  it('navigates forward, backward and marks step seen on completion', async () => {
    const wrapper = mount(OnboardingTour, {
      props: { stepKey: 'home', steps },
      global: { stubs: { Teleport: true } },
    });

    await wrapper.vm.startIfNotSeen();
    await flushPromises();

    await wrapper.find('.hb-tutorial__btn--primary').trigger('click');
    await flushPromises();
    expect(wrapper.find('.hb-tutorial__title').text()).toBe('Passo 2');
    expect(wrapper.find('.hb-tutorial__btn--primary').text()).toBe('Entendi');

    await wrapper.find('.hb-tutorial__btn--secondary').trigger('click');
    await flushPromises();
    expect(wrapper.find('.hb-tutorial__title').text()).toBe('Passo 1');

    await wrapper.find('.hb-tutorial__skip').trigger('click');
    await flushPromises();
    expect(mockMarkStepSeen).toHaveBeenCalledWith('home');
    expect(wrapper.find('.hb-tutorial').exists()).toBe(false);
  });

  it('supports keyboard navigation (ArrowRight, ArrowLeft, Escape)', async () => {
    const wrapper = mount(OnboardingTour, {
      props: { stepKey: 'home', steps },
      global: { stubs: { Teleport: true } },
    });

    await wrapper.vm.startIfNotSeen();
    await flushPromises();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await flushPromises();
    expect(wrapper.find('.hb-tutorial__title').text()).toBe('Passo 2');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await flushPromises();
    expect(wrapper.find('.hb-tutorial__title').text()).toBe('Passo 1');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(mockMarkStepSeen).toHaveBeenCalledWith('home');
    expect(wrapper.find('.hb-tutorial').exists()).toBe(false);
  });
});

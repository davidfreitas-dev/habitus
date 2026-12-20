import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import AppHeader from '@/components/app/AppHeader.vue';
import AppBackButton from '@/components/app/AppBackButton.vue';
import AppHeading from '@/components/app/AppHeading.vue';
import HabitNewButton from '@/components/features/habits/HabitNewButton.vue';
import BaseProgressBar from '@/components/base/BaseProgressBar.vue';
import BaseCheckbox from '@/components/base/BaseCheckbox.vue';
import BaseChip from '@/components/base/BaseChip.vue';
import BaseFilterChips from '@/components/base/BaseFilterChips.vue';

const routerGoMock = vi.fn();
const routerPushMock = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({
    go: routerGoMock,
    push: routerPushMock,
  }),
}));

describe('BaseProgressBar.vue', () => {
  it('renders ion-progress-bar with normalized value corresponding to progress percentage', () => {
    const wrapper = mount(BaseProgressBar, {
      props: {
        progress: 75,
      },
    });

    const bar = wrapper.find('ion-progress-bar');
    expect(bar.exists()).toBe(true);
    expect(bar.attributes('style')).toContain('--progress-width: 75%');
  });
});

describe('BaseCheckbox.vue', () => {
  it('emits handleItem on label click', async () => {
    const wrapper = mount(BaseCheckbox, {
      props: {
        label: 'Ler livro',
        isChecked: false,
      },
    });

    const label = wrapper.find('ion-label');
    await label.trigger('click');

    expect(wrapper.emitted('handleItem')).toBeTruthy();
  });

  it('does not emit handleItem when clicking an anchor link inside label slot', async () => {
    const wrapper = mount(BaseCheckbox, {
      props: {
        isChecked: false,
      },
      slots: {
        default: '<a href="#" id="terms-link">Termos de Uso</a>',
      },
    });

    const link = wrapper.find('#terms-link');
    await link.trigger('click', { preventDefault: () => {} });

    expect(wrapper.emitted('handleItem')).toBeFalsy();
  });
});

describe('BaseChip.vue', () => {
  it('renders label in ion-label', () => {
    const wrapper = mount(BaseChip, {
      props: {
        label: 'Produtividade',
      },
      global: {
        stubs: {
          IonChip: { template: '<div class="ion-chip-stub"><slot /></div>' },
          IonLabel: { template: '<span class="ion-label-stub"><slot /></span>' },
        },
      },
    });

    const chip = wrapper.find('.ion-chip-stub');
    expect(chip.exists()).toBe(true);
    expect(wrapper.find('.ion-label-stub').text()).toBe('Produtividade');
  });

  it('applies active class when isActive is true', () => {
    const wrapper = mount(BaseChip, {
      props: {
        label: 'Ativo',
        isActive: true,
      },
    });

    expect(wrapper.find('ion-chip').classes()).toContain('active');
  });

  it('emits click event when clicked', async () => {
    const wrapper = mount(BaseChip, {
      props: {
        label: 'Clicável',
      },
    });

    await wrapper.find('ion-chip').trigger('click');
    expect(wrapper.emitted('click')).toBeTruthy();
  });
});

describe('BaseFilterChips.vue', () => {
  const options = [
    { label: 'Todos', value: null },
    { label: 'Dom', value: 0 },
    { label: 'Seg', value: 1 },
    { label: 'Ter', value: 2, disabled: true },
  ];

  it('renders all filter chip items and sets active state', () => {
    const wrapper = mount(BaseFilterChips, {
      props: {
        items: options,
        modelValue: 0,
      },
    });

    const chips = wrapper.findAllComponents(BaseChip);
    expect(chips).toHaveLength(4);
    expect(chips[0].text()).toBe('Todos');
    expect(chips[1].text()).toBe('Dom');
    expect(chips[1].classes()).toContain('active');
    expect(chips[0].classes()).not.toContain('active');
  });

  it('emits update:modelValue and change on item click', async () => {
    const wrapper = mount(BaseFilterChips, {
      props: {
        items: options,
        modelValue: null,
      },
    });

    const chips = wrapper.findAllComponents(BaseChip);
    await chips[2].trigger('click');

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([1]);
    expect(wrapper.emitted('change')?.[0]).toEqual([1]);
  });

  it('does not emit events when disabled chip is clicked', async () => {
    const wrapper = mount(BaseFilterChips, {
      props: {
        items: options,
        modelValue: null,
      },
    });

    const chips = wrapper.findAllComponents(BaseChip);
    await chips[3].trigger('click');

    expect(wrapper.emitted('update:modelValue')).toBeFalsy();
    expect(wrapper.emitted('change')).toBeFalsy();
  });

  it('applies wrap class when wrap prop is true', () => {
    const wrapper = mount(BaseFilterChips, {
      props: {
        items: options,
        wrap: true,
      },
    });

    expect(wrapper.find('.filter-chips').classes()).toContain('filter-chips--wrap');
  });

  it('scrolls container to center chip when clicked', async () => {
    const scrollToMock = vi.fn();
    const wrapper = mount(BaseFilterChips, {
      props: {
        items: options,
        modelValue: null,
      },
      attachTo: document.body,
    });

    const container = wrapper.find('.filter-chips').element as HTMLElement;
    container.scrollTo = scrollToMock;
    Object.defineProperty(container, 'offsetWidth', { value: 300, configurable: true });

    const chips = wrapper.findAllComponents(BaseChip);
    const targetElement = chips[2].element as HTMLElement;
    Object.defineProperty(targetElement, 'offsetLeft', { value: 200, configurable: true });
    Object.defineProperty(targetElement, 'offsetWidth', { value: 60, configurable: true });

    await chips[2].trigger('click');

    expect(scrollToMock).toHaveBeenCalledWith({
      left: 80,
      behavior: 'smooth',
    });

    wrapper.unmount();
  });
});

describe('AppHeader.vue', () => {
  it('renders title without back button when showBack is false', () => {
    const wrapper = mount(AppHeader, {
      props: {
        title: 'Opções',
      },
    });

    expect(wrapper.find('.app-header-leading').exists()).toBe(true);
    expect(wrapper.findComponent(AppHeading).props('title')).toBe('Opções');
    expect(wrapper.findComponent(AppBackButton).exists()).toBe(false);
  });

  it('renders back button and title together in the same leading row when showBack is true', () => {
    const wrapper = mount(AppHeader, {
      props: {
        title: 'Edição de Perfil',
        showBack: true,
      },
    });

    const leading = wrapper.find('.app-header-leading');
    expect(leading.exists()).toBe(true);
    expect(leading.findComponent(AppBackButton).exists()).toBe(true);
    expect(leading.findComponent(AppHeading).props('title')).toBe('Edição de Perfil');
  });

  it('renders trailing actions in the end slot alongside the title', () => {
    const wrapper = mount(AppHeader, {
      props: {
        title: 'Meus Hábitos',
      },
      slots: {
        end: '<button id="new-habit-action">Novo</button>',
      },
    });

    expect(wrapper.find('.app-header-actions #new-habit-action').exists()).toBe(true);
    expect(wrapper.findComponent(AppHeading).props('title')).toBe('Meus Hábitos');
  });

  it('supports custom default slot without rendering app-header-inner when no props are provided', () => {
    const wrapper = mount(AppHeader, {
      slots: {
        default: '<div class="custom-header">Custom</div>',
      },
    });

    expect(wrapper.find('.app-header-inner').exists()).toBe(false);
    expect(wrapper.find('.custom-header').text()).toBe('Custom');
  });
});

describe('HabitNewButton.vue', () => {
  it('renders default outlined button with label', () => {
    const wrapper = mount(HabitNewButton);

    expect(wrapper.find('ion-button.habit-new-button--default').exists()).toBe(true);
    expect(wrapper.text()).toContain('Novo');
  });

  it('renders discreet icon-only button when variant is icon', () => {
    const wrapper = mount(HabitNewButton, {
      props: {
        variant: 'icon',
      },
      attrs: {
        id: 'onboarding-habits-new',
      },
    });

    const button = wrapper.find('ion-button.habit-new-button--icon');
    expect(button.exists()).toBe(true);
    expect(button.attributes('id')).toBe('onboarding-habits-new');
    expect(button.attributes('aria-label')).toBe('Novo hábito');
    expect(wrapper.text()).toBe('');
  });
});

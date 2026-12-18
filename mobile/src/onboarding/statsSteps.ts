import type { OnboardingStepEntity } from '@/types/onboarding';

export const statsSteps: OnboardingStepEntity[] = [
  {
    attachTo: { element: '#onboarding-streaks-grid' },
    content: {
      title: 'Sua sequência e ritmo semanal',
      description: 'Acompanhe sua sequência atual, seu ritmo de segunda a domingo, seu recorde e suas proteções disponíveis.',
    },
    options: {
      popper: {
        placement: 'bottom',
      },
    },
  },
  {
    attachTo: { element: '#onboarding-period-selector' },
    content: {
      title: 'Filtro de período',
      description: 'Altere entre semana (S), mês (M), trimestres ou ano (A) para visualizar sua taxa de conclusão no gráfico abaixo.',
    },
    options: {
      popper: {
        placement: 'bottom',
      },
    },
  },
];

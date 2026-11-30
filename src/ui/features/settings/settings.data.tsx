import type { ReactNode } from 'react';
import {
    IconAdjustments,
    IconBuildingStore,
    IconColorSwatch,
    IconDeviceDesktop,
    IconFolder,
    IconPercentage,
    IconRobot,
    IconTag,
} from '@tabler/icons-react';

export interface SettingsCategory {
    value: string;
    label: string;
    description: string;
    icon: ReactNode;
    disabled: boolean;
}

export const settingsCategories: SettingsCategory[] = [
    {
        value: 'general',
        label: 'Geral',
        description: 'Preferências gerais do aplicativo.',
        icon: <IconAdjustments size={18} stroke={1.5} />,
        disabled: false,
    },
    {
        value: 'interface',
        label: 'Interface',
        description: 'Personalize como as informações são exibidas nas telas do aplicativo.',
        icon: <IconDeviceDesktop size={18} stroke={1.5} />,
        disabled: false,
    },
    {
        value: 'margins',
        label: 'Margens',
        description: 'Crie atalhos nomeados para percentuais de markup.',
        icon: <IconPercentage size={18} stroke={1.5} />,
        disabled: false,
    },
    {
        value: 'brands',
        label: 'Marcas',
        description: 'Cadastre e gerencie marcas associadas aos itens.',
        icon: <IconBuildingStore size={18} stroke={1.5} />,
        disabled: false,
    },
    {
        value: 'status-aliases',
        label: 'Status',
        description: 'Personalize os nomes dos status coloridos dos orçamentos.',
        icon: <IconTag size={18} stroke={1.5} />,
        disabled: false,
    },
    {
        value: 'prompts',
        label: 'Prompts',
        description: 'Crie prompts personalizados para a importação de itens por texto.',
        icon: <IconRobot size={18} stroke={1.5} />,
        disabled: false,
    },
    {
        value: 'appearance',
        label: 'Aparência',
        description: 'Escolha o tema visual do aplicativo.',
        icon: <IconColorSwatch size={18} stroke={1.5} />,
        disabled: false,
    },
    {
        value: 'files',
        label: 'Arquivos',
        description: 'Preferências de arquivos serão adicionadas aqui.',
        icon: <IconFolder size={18} stroke={1.5} />,
        disabled: true,
    },
];

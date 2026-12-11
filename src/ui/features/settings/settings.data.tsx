import type { ReactNode } from 'react';
import {
    IconAdjustments,
    IconBuildingStore,
    IconColumns3,
    IconColorSwatch,
    IconDeviceFloppy,
    IconFileInvoice,
    IconFolder,
    IconListDetails,
    IconPercentage,
    IconRobot,
    IconReceipt,
    IconTag,
    IconTruckDelivery,
} from '@tabler/icons-react';

export interface SettingsCategory {
    value: string;
    label: string;
    description: string;
    icon: ReactNode;
    disabled: boolean;
    group: string;
}

export const quotationStatusSettingsCategory: SettingsCategory = {
    value: 'status-aliases',
    label: 'Status',
    description: 'Personalize os nomes dos status coloridos dos orçamentos.',
    icon: <IconTag size={18} stroke={1.5} />,
    disabled: false,
    group: 'ORÇAMENTOS',
};

export const settingsCategories: SettingsCategory[] = [
    {
        value: 'general',
        label: 'Geral',
        description: 'Preferências gerais do aplicativo.',
        icon: <IconAdjustments size={18} stroke={1.5} />,
        disabled: false,
        group: 'PREFERÊNCIAS',
    },
    {
        value: 'data-backups',
        label: 'Dados e backups',
        description: 'Gerencie backups locais e transfira seus dados para outro computador.',
        icon: <IconDeviceFloppy size={18} stroke={1.5} />,
        disabled: false,
        group: 'DADOS',
    },
    {
        value: 'budget-settings',
        label: 'Padrões',
        description: 'Defina como novos orçamentos serão iniciados.',
        icon: <IconReceipt size={17} stroke={1.6} />,
        disabled: false,
        group: 'ORÇAMENTOS',
    },
    {
        value: 'budget-columns',
        label: 'Colunas',
        description: 'Escolha as colunas exibidas no modo simples dos orçamentos.',
        icon: <IconColumns3 size={17} stroke={1.6} />,
        disabled: false,
        group: 'ORÇAMENTOS',
    },
    {
        value: 'item-form-settings',
        label: 'Padrões',
        description: 'Configure os valores e o modo inicial do formulário do item.',
        icon: <IconFileInvoice size={17} stroke={1.6} />,
        disabled: false,
        group: 'FORMULÁRIO DO ITEM',
    },
    {
        value: 'item-form-fields',
        label: 'Campos',
        description: 'Escolha quais campos aparecem no modo simples do formulário.',
        icon: <IconListDetails size={17} stroke={1.6} />,
        disabled: false,
        group: 'FORMULÁRIO DO ITEM',
    },
    {
        value: 'margins',
        label: 'Margens',
        description: 'Crie atalhos nomeados para percentuais de markup.',
        icon: <IconPercentage size={18} stroke={1.5} />,
        disabled: false,
        group: 'PERSONALIZAÇÃO',
    },
    {
        value: 'payment-conditions',
        label: 'Condições de pagamento',
        description: 'Cadastre sugestões de texto para os pedidos.',
        icon: <IconReceipt size={18} stroke={1.5} />,
        disabled: false,
        group: 'PERSONALIZAÇÃO',
    },
    {
        value: 'brands',
        label: 'Marcas',
        description: 'Cadastre, gerencie e compartilhe por JSON marcas associadas aos itens.',
        icon: <IconBuildingStore size={18} stroke={1.5} />,
        disabled: false,
        group: 'PERSONALIZAÇÃO',
    },
    {
        value: 'suppliers',
        label: 'Fornecedores',
        description: 'Cadastre fornecedores e campos extras para os pedidos.',
        icon: <IconTruckDelivery size={18} stroke={1.5} />,
        disabled: false,
        group: 'PERSONALIZAÇÃO',
    },
    {
        value: 'prompts',
        label: 'Prompts',
        description: 'Crie prompts personalizados para a importação de itens por texto.',
        icon: <IconRobot size={18} stroke={1.5} />,
        disabled: false,
        group: 'PERSONALIZAÇÃO',
    },
    {
        value: 'appearance',
        label: 'Aparência',
        description: 'Escolha o tema visual e ajuste a escala do aplicativo.',
        icon: <IconColorSwatch size={18} stroke={1.5} />,
        disabled: false,
        group: 'PREFERÊNCIAS',
    },
    {
        value: 'files',
        label: 'Arquivos',
        description: 'Preferências de arquivos serão adicionadas aqui.',
        icon: <IconFolder size={18} stroke={1.5} />,
        disabled: true,
        group: 'PERSONALIZAÇÃO',
    },
];

export const appSettingsCategories = settingsCategories.filter((category) =>
    category.value !== 'budget-settings'
    && category.value !== 'budget-columns'
);

export const getSettingsCategory = (value: string): SettingsCategory => {
    const category = value === quotationStatusSettingsCategory.value
        ? quotationStatusSettingsCategory
        : settingsCategories.find((item) => item.value === value);
    if (!category) throw new Error(`Categoria de configuração desconhecida: ${value}`);
    return category;
};

export interface Category {
    id: string;
    name: string;
    slug: string;
    description?: string;
    icon?: string;
    image_url?: string;
    display_order: number;
    is_active: boolean;
    show_on_home: boolean;
    show_in_menu: boolean;
    created_at?: string;
    updated_at?: string;
    subcategories?: Subcategory[];
}

export interface Subcategory {
    id: string;
    category_id: string;
    name: string;
    slug: string;
    description?: string;
    icon?: string;
    display_order: number;
    is_active: boolean;
    created_at?: string;
    updated_at?: string;
}

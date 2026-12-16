import type { ComponentType } from 'react';
import { Cadastro } from '../pages/public/cadastro';

type RouteMap = Record<string, ComponentType>;

export const RoutesPath: RouteMap = {
  '/': Cadastro,
};

export const PrivateRoutesPath: RouteMap = {
  // Adicione aqui as páginas que exigirem autenticação.
};

import { useMemo } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PrivateRoutesPath, RoutesPath } from './routespath';
import { PrivateRoute } from './PrivateRoutes';

export const RouterManager = () => {
  const privateRoutes = useMemo(
    () =>
      Object.entries(PrivateRoutesPath).map(([path, RouteComponent]) => (
        <Route key={path} element={<PrivateRoute />}>
          <Route path={path} element={<RouteComponent />} />
        </Route>
      )),
    [],
  );

  const publicRoutes = useMemo(
    () =>
      Object.entries(RoutesPath).map(([path, RouteComponent]) => (
        <Route key={path} path={path} element={<RouteComponent />} />
      )),
    [],
  );

  return (
    <BrowserRouter>
      <Routes>{[...privateRoutes, ...publicRoutes]}</Routes>
    </BrowserRouter>
  );
};


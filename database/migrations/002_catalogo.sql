-- 002 - Catalogo real (11 productos / 3 combos)
INSERT INTO niveles_picor (id, label, precio) VALUES
  ('sin', 'Sin picor', 0), ('suave', 'Suave', 0), ('medio', 'Medio', 0.25), ('fuego', 'Fuego', 0.50)
ON CONFLICT (id) DO NOTHING;

INSERT INTO extras (id, label, precio) VALUES
  ('chamoy', 'Extra chamoy', 0.50), ('gomitas', 'Extra gomitas', 0.75),
  ('limon', 'Limon y sal', 0.25), ('chile', 'Chile en polvo', 0.25)
ON CONFLICT (id) DO NOTHING;

INSERT INTO zonas_entrega (id, label, precio) VALUES
  ('retiro', 'Retiro en tienda', 0), ('quito-norte', 'Quito Norte', 1.50),
  ('quito-sur', 'Quito Sur', 1.75), ('valle', 'Valle de los Chillos / Cumbaya', 2.00)
ON CONFLICT (id) DO NOTHING;

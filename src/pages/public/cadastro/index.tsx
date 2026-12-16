import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {Alert,Box, Button, Chip,CssBaseline,Divider,MenuItem,Paper,Stack,TextField,ThemeProvider,Typography,createTheme,
} from "@mui/material";import {AssessmentOutlined, ArrowForward,CheckCircleOutlined,CrisisAlertOutlined,LocationOnOutlined,MedicalServicesOutlined,
  PersonAddAlt1Outlined,
  RestaurantOutlined,
  SearchOutlined,
  ShieldOutlined,
  SwapHorizOutlined,
  WaterDropOutlined,
} from "@mui/icons-material";
import { axiosClient } from "../../../services/service";
import type { LatLngTuple } from "leaflet";

const LocationPicker = lazy(async () => {
  const module = await import("./components/LocationPicker");
  return { default: module.LocationPicker };
});

const DRAFT_KEY = "@zssn:survivor-draft";
type Resource = "water" | "food" | "medication" | "ammunition";

interface SurvivorForm {
  name: string;
  age: string;
  gender: string;
  latitude: string;
  longitude: string;
  inventory: Record<Resource, string>;
}

const emptyForm: SurvivorForm = {
  name: "",
  age: "",
  gender: "",
  latitude: "",
  longitude: "",
  inventory: { water: "0", food: "0", medication: "0", ammunition: "0" },
};

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#b8ec72", contrastText: "#172012" },
    background: { default: "#111512", paper: "#191f1b" },
    text: { primary: "#e9e9e2", secondary: "#929b93" },
    divider: "#2b332e",
    success: { main: "#b8ec72" },
  },
  typography: {
    fontFamily: "Roboto, Arial, sans-serif",
    h1: { fontFamily: "Manrope, sans-serif", fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.12 },
    h2: { fontFamily: "Manrope, sans-serif", fontWeight: 700, letterSpacing: "-0.035em" },
    h3: { fontFamily: "Manrope, sans-serif", fontWeight: 700, letterSpacing: "-0.035em" },
    h4: { fontFamily: "Manrope, sans-serif", fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.15 },
    h5: { fontFamily: "Manrope, sans-serif", fontWeight: 700, letterSpacing: "-0.025em" },
    h6: { fontFamily: "Manrope, sans-serif", fontWeight: 700, letterSpacing: "-0.02em" },
    subtitle1: { fontFamily: "Manrope, sans-serif", fontWeight: 600 },
    subtitle2: { fontFamily: "Manrope, sans-serif", fontWeight: 600, letterSpacing: "-0.01em" },
    button: { fontWeight: 700, letterSpacing: "0.01em", textTransform: "none" },
    overline: { fontWeight: 700, letterSpacing: "0.12em", lineHeight: 1.6 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiTextField: {
      defaultProps: { size: "small", fullWidth: true },
      styleOverrides: {
        root: { "& .MuiOutlinedInput-root": { backgroundColor: "#141a16" } },
      },
    },
    MuiButton: { styleOverrides: { root: { borderRadius: 8, minHeight: 40 } } },
  },
});

const resources: {
  key: Resource;
  label: string;
  icon: typeof WaterDropOutlined;
}[] = [
  { key: "water", label: "Água", icon: WaterDropOutlined },
  { key: "food", label: "Comida", icon: RestaurantOutlined },
  { key: "medication", label: "Medicação", icon: MedicalServicesOutlined },
  { key: "ammunition", label: "Munição", icon: CrisisAlertOutlined },
];

function getDraft(): SurvivorForm {
  try {
    const draft = localStorage.getItem(DRAFT_KEY);
    return draft
      ? ({ ...emptyForm, ...JSON.parse(draft) } as SurvivorForm)
      : emptyForm;
  } catch {
    return emptyForm;
  }
}

export const Cadastro = () => {
  const [form, setForm] = useState<SurvivorForm>(getDraft);
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);
  const initialLocationRequested = useRef(false);

  const useCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setFeedback({
        kind: "error",
        message: "Este navegador não oferece acesso à localização.",
      });
      return;
    }

    setIsLocating(true);
    setFeedback(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setForm((current) => ({
          ...current,
          latitude: coords.latitude.toFixed(6),
          longitude: coords.longitude.toFixed(6),
        }));
        setIsLocating(false);
      },
      () => {
        setFeedback({
          kind: "error",
          message:
            "Não foi possível obter sua localização. Informe as coordenadas manualmente ou escolha um ponto no mapa.",
        });
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form]);

  useEffect(() => {
    if (initialLocationRequested.current) return;
    if (form.latitude || form.longitude) {
      initialLocationRequested.current = true;
      return;
    }

    initialLocationRequested.current = true;
    useCurrentLocation();
  }, [form.latitude, form.longitude, useCurrentLocation]);

  const update = (
    field: "name" | "age" | "gender" | "latitude" | "longitude",
    value: string,
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateResource = (resource: Resource, value: string) => {
    setForm((current) => ({
      ...current,
      inventory: { ...current.inventory, [resource]: value },
    }));
  };


  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    const payload = {
      name: form.name.trim(),
      age: Number(form.age),
      gender: form.gender,
      last_location: {
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      },
      inventory: Object.fromEntries(
        Object.entries(form.inventory).map(([key, value]) => [
          key,
          Number(value),
        ]),
      ),
    };

    try {
      await axiosClient.post("/survivors/", payload);
      localStorage.removeItem(DRAFT_KEY);
      setForm(emptyForm);
      setFeedback({
        kind: "success",
        message: "Sobrevivente cadastrado com sucesso.",
      });
    } catch {
      setFeedback({
        kind: "error",
        message:
          "Não foi possível conectar à base de sobreviventes. Seus dados ficaram salvos neste dispositivo.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const latitude = form.latitude === "" ? Number.NaN : Number(form.latitude);
  const longitude = form.longitude === "" ? Number.NaN : Number(form.longitude);
  const mapPosition: LatLngTuple | null =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
      ? [latitude, longitude]
      : null;

  const selectMapLocation = ([selectedLatitude, selectedLongitude]: LatLngTuple) => {
    setForm((current) => ({
      ...current,
      latitude: selectedLatitude.toFixed(6),
      longitude: selectedLongitude.toFixed(6),
    }));
    setFeedback(null);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "background.default",
          color: "text.primary",
        }}
      >
        <Box
          component="aside"
          sx={{
            position: { xs: "relative", md: "fixed" },
            inset: { md: "0 auto 0 0" },
            zIndex: 2,
            display: "flex",
            width: { xs: "100%", md: 248 },
            flexDirection: "column",
            borderRight: { xs: 0, md: 1 },
            borderBottom: { xs: 1, md: 0 },
            borderColor: "divider",
            bgcolor: "#151a16",
            p: { xs: 2, md: 2.5 },
          }}
        >
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center", mb: { xs: 0, md: 5 } }}
          >
            <Box
              sx={{
                display: "grid",
                width: 40,
                height: 40,
                placeItems: "center",
                borderRadius: "12px 12px 12px 3px",
                bgcolor: "primary.main",
                color: "primary.contrastText",
                fontSize: 23,
                fontWeight: 800,
              }}
            >
              Z
            </Box>
            <Box>
              <Typography sx={{ fontFamily: "Manrope, sans-serif", fontSize: 18, fontWeight: 800, letterSpacing: 1.5 }}>
                ZSSN
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontSize: 9, letterSpacing: 1 }}
              >
                REDE DE SOBREVIVÊNCIA
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ display: { xs: "none", md: "block" } }}>
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ pl: 1, letterSpacing: 1.5 }}
            >
              CENTRAL
            </Typography>
            <Stack
              component="nav"
              aria-label="Navegação principal"
              spacing={0.5}
              sx={{ mt: 1 }}
            >
              <Button
                startIcon={<PersonAddAlt1Outlined />}
                color="primary"
                sx={{
                  justifyContent: "flex-start",
                  px: 1.5,
                  bgcolor: "#283322",
                  color: "#d9f6b3",
                }}
              >
                Cadastrar sobrevivente
              </Button>
              <Button
                disabled
                startIcon={<SearchOutlined />}
                sx={{ justifyContent: "flex-start", px: 1.5 }}
              >
                Buscar sobreviventes
              </Button>
              <Button
                disabled
                startIcon={<SwapHorizOutlined />}
                sx={{ justifyContent: "flex-start", px: 1.5 }}
              >
                Realizar troca
              </Button>
              <Button
                disabled
                startIcon={<AssessmentOutlined />}
                sx={{ justifyContent: "flex-start", px: 1.5 }}
              >
                Relatórios
              </Button>
            </Stack>
          </Box>

          <Stack
            direction="row"
            spacing={1.25}
            sx={{
              alignItems: "center",
              display: { xs: "none", md: "flex" },
              mt: "auto",
              pt: 2,
              borderTop: 1,
              borderColor: "divider",
            }}
          >
            <CheckCircleOutlined color="success" fontSize="small" />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Sinal seguro
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Rede operacional
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Box
          component="section"
          sx={{ ml: { xs: 0, md: "248px" }, minHeight: "100vh" }}
        >
          <Stack
            component="header"
            direction="row"
            sx={{
              height: 62,
              px: { xs: 2, md: 5 },
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: 1,
              borderColor: "divider",
              bgcolor: "#141915",
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Typography variant="caption" color="text.secondary">
                Central
              </Typography>
              <Typography variant="caption" color="text.secondary">
                /
              </Typography>
              <Typography variant="caption">Novo sobrevivente</Typography>
            </Stack>
            <Chip
              size="small"
              icon={<CheckCircleOutlined />}
              label="SISTEMA ATIVO"
              variant="outlined"
              color="success"
            />
          </Stack>

          <Box
            sx={{
              maxWidth: 1240,
              mx: "auto",
              px: { xs: 2, md: 5 },
              py: { xs: 3, md: 6 },
            }}
          >
            <Stack
              direction="row"
              sx={{
                justifyContent: "space-between",
                alignItems: "flex-end",
                mb: 3.5,
              }}
            >
              <Box>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center", mb: 1 }}
                >
                  <Box sx={{ width: 16, height: 1, bgcolor: "primary.main" }} />
                  <Typography
                    variant="overline"
                    color="primary.main"
                    sx={{ letterSpacing: 1.4 }}
                  >
                    REGISTRO DA RESISTÊNCIA
                  </Typography>
                </Stack>
                <Typography variant="h4" sx={{ fontSize: { xs: 27, md: 34 } }}>
                  Novo sobrevivente
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 0.75 }}
                >
                  Registre um novo membro e os recursos que ele traz para o
                  grupo.
                </Typography>
              </Box>
              <Box
                sx={{
                  display: { xs: "none", sm: "block" },
                  textAlign: "right",
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block" }}
                >
                  FICHA
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                  ZS—001
                </Typography>
              </Box>
            </Stack>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 260px" },
                gap: 2,
                alignItems: "start",
              }}
            >
              <Box
                component="form"
                onSubmit={handleSubmit}
                sx={{ display: "grid", gap: 1.5 }}
              >
                <Paper
                  component="section"
                  variant="outlined"
                  sx={{ p: { xs: 2, sm: 2.75 }, borderColor: "divider" }}
                >
                  <SectionHeading
                    number="01"
                    title="Identificação"
                    subtitle="Informações básicas do sobrevivente"
                  />
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                      gap: 2,
                    }}
                  >
                    <TextField
                      label="Nome completo"
                      required
                      autoComplete="name"
                      slotProps={{ htmlInput: { maxLength: 120 } }}
                      placeholder="Ex.: Ana Costa"
                      value={form.name}
                      onChange={(event) => update("name", event.target.value)}
                      sx={{ gridColumn: { sm: "1 / -1" } }}
                    />
                    <TextField
                      label="Idade"
                      required
                      type="number"
                      slotProps={{ htmlInput: { min: 1, max: 120 } }}
                      placeholder="Ex.: 28"
                      value={form.age}
                      onChange={(event) => update("age", event.target.value)}
                    />
                    <TextField
                      label="Gênero"
                      required
                      select
                      value={form.gender}
                      onChange={(event) => update("gender", event.target.value)}
                    >
                      <MenuItem value="female">Feminino</MenuItem>
                      <MenuItem value="male">Masculino</MenuItem>
                      <MenuItem value="other">Outro</MenuItem>
                      <MenuItem value="undisclosed">
                        Prefere não informar
                      </MenuItem>
                    </TextField>
                  </Box>
                </Paper>

                <Paper
                  component="section"
                  variant="outlined"
                  sx={{ p: { xs: 2, sm: 2.75 }, borderColor: "divider" }}
                >
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5}
                    sx={{
                      alignItems: { xs: "stretch", sm: "center" },
                      justifyContent: "space-between",
                      mb: 2.5,
                    }}
                  >
                    <SectionHeading
                      number="02"
                      title="Última localização"
                      subtitle="Onde o sobrevivente foi visto pela última vez"
                    />
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<LocationOnOutlined />}
                      onClick={useCurrentLocation}
                      disabled={isLocating}
                      sx={{ flexShrink: 0 }}
                    >
                      {isLocating ? "Localizando…" : "Usar minha localização"}
                    </Button>
                  </Stack>
                  <Suspense
                    fallback={
                      <Box
                        sx={{
                          height: { xs: 280, sm: 360 },
                          display: "grid",
                          placeItems: "center",
                          border: 1,
                          borderColor: "divider",
                          borderRadius: 2,
                          color: "text.secondary",
                        }}
                      >
                        Carregando mapa….
                      </Box>
                    }
                  >
                    <LocationPicker
                      position={mapPosition}
                      onSelect={selectMapLocation}
                    />
                  </Suspense>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 1.25, mb: 2 }}
                  >
                    Clique no mapa ou arraste o marcador para ajustar a posição.
                    As coordenadas acompanham o ponto selecionado.
                    {isLocating ? " Buscando sua posição atual…" : ""}
                  </Typography>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                      gap: 2,
                    }}
                  >
                    <TextField
                      label="Latitude"
                      required
                      type="number"
                      slotProps={{
                        htmlInput: { step: "any", min: -90, max: 90 },
                      }}
                      placeholder="-23.550520"
                      value={form.latitude}
                      onChange={(event) =>
                        update("latitude", event.target.value)
                      }
                    />
                    <TextField
                      label="Longitude"
                      required
                      type="number"
                      slotProps={{
                        htmlInput: { step: "any", min: -180, max: 180 },
                      }}
                      placeholder="-46.633308"
                      value={form.longitude}
                      onChange={(event) =>
                        update("longitude", event.target.value)
                      }
                    />
                  </Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 1.5 }}
                  >
                    Permita o acesso à localização ou informe as coordenadas
                    manualmente.
                  </Typography>
                </Paper>

                <Paper
                  component="section"
                  variant="outlined"
                  sx={{ p: { xs: 2, sm: 2.75 }, borderColor: "divider" }}
                >
                  <Stack
                    direction="row"
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      mb: 2.5,
                    }}
                  >
                    <SectionHeading
                      number="03"
                      title="Inventário inicial"
                      subtitle="Recursos declarados no momento do cadastro"
                    />
                    <Chip
                      label="DECLARAÇÃO INICIAL"
                      size="small"
                      color="success"
                      variant="outlined"
                      sx={{ display: { xs: "none", sm: "flex" }, fontSize: 9 }}
                    />
                  </Stack>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                      gap: 1.25,
                    }}
                  >
                    {resources.map(({ key, label, icon: Icon }) => (
                      <Paper
                        key={key}
                        variant="outlined"
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.25,
                          p: 1.25,
                          borderColor: "divider",
                          bgcolor: "#151b17",
                        }}
                      >
                        <Icon color="primary" fontSize="small" />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {label}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            unidades
                          </Typography>
                        </Box>
                        <TextField
                          aria-label={`Quantidade de ${label}`}
                          type="number"
                          slotProps={{ htmlInput: { min: 0, step: 1 } }}
                          value={form.inventory[key]}
                          onChange={(event) =>
                            updateResource(key, event.target.value)
                          }
                          sx={{ width: 82 }}
                        />
                      </Paper>
                    ))}
                  </Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 1.75 }}
                  >
                    Após o cadastro, os itens só poderão ser alterados por meio
                    de trocas.
                  </Typography>
                </Paper>

                {feedback && (
                  <Alert severity={feedback.kind}>{feedback.message}</Alert>
                )}
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{
                    alignItems: "center",
                    justifyContent: "space-between",
                    pt: 0.5,
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{ alignItems: "center" }}
                  >
                    <CheckCircleOutlined color="success" fontSize="small" />
                    <Typography variant="caption" color="text.secondary">
                      Rascunho salvo automaticamente neste dispositivo
                    </Typography>
                  </Stack>
                  <Button
                    type="submit"
                    variant="contained"
                    endIcon={<ArrowForward />}
                    disabled={isSubmitting}
                    sx={{ minWidth: 230 }}
                  >
                    {isSubmitting ? "Enviando…" : "Cadastrar sobrevivente"}
                  </Button>
                </Stack>
              </Box>

              <Paper
                component="aside"
                variant="outlined"
                sx={{
                  display: { xs: "none", lg: "block" },
                  position: "sticky",
                  top: 18,
                  overflow: "hidden",
                  p: 2.5,
                  borderColor: "#384334",
                  background: "linear-gradient(155deg, #222b20, #191f1b 48%)",
                }}
              >
                <ShieldOutlined color="primary" sx={{ mb: 2 }} />
                <Typography
                  variant="overline"
                  color="primary.main"
                  sx={{ display: "block", fontSize: 9, letterSpacing: 1 }}
                >
                  PROTOCOLO DE SEGURANÇA
                </Typography>
                <Typography variant="h6" sx={{ mt: 1, lineHeight: 1.35 }}>
                  Um grupo forte começa com informação confiável.
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1.25, lineHeight: 1.7 }}
                >
                  Confira os dados e o inventário antes de concluir. O registro
                  inicial não poderá ser editado depois.
                </Typography>
                <Divider sx={{ my: 2 }} />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block" }}
                >
                  ITENS PERMITIDOS
                </Typography>
                <Typography
                  variant="h5"
                  sx={{ fontWeight: 700, mt: 0.5, mb: 2 }}
                >
                  04{" "}
                  <Typography
                    component="span"
                    variant="body2"
                    color="text.secondary"
                  >
                    recursos
                  </Typography>
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block" }}
                >
                  ALTERAÇÃO DE INVENTÁRIO
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  Somente por troca
                </Typography>
                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">
                  Cada registro ajuda a manter a rede viva.
                </Typography>
              </Paper>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              sx={{
                justifyContent: "space-between",
                mt: 4,
                pt: 1.5,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              <Typography variant="caption" color="text.secondary">
                ZSSN · REDE DE SOBREVIVÊNCIA
              </Typography>
              <Typography variant="caption" color="text.secondary">
                PROTEJA OS SEUS. COMPARTILHE RECURSOS.
              </Typography>
            </Stack>
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
};

interface SectionHeadingProps {
  number: string;
  title: string;
  subtitle: string;
}

function SectionHeading({ number, title, subtitle }: SectionHeadingProps) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2.5 }}>
      <Box
        sx={{
          display: "grid",
          width: 32,
          height: 32,
          flexShrink: 0,
          placeItems: "center",
          border: 1,
          borderColor: "#39433b",
          borderRadius: 1.5,
          color: "primary.main",
          fontFamily: "monospace",
          fontSize: 12,
        }}
      >
        {number}
      </Box>
      <Box>
        <Typography variant="subtitle2">{title}</Typography>
        <Typography variant="caption" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>
    </Stack>
  );
}

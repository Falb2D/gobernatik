import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, LogOut, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { demoAccess } from "../services/cobit";
import {
  errorMessage,
  fetchOrganizations,
  fetchSession,
  saveOrganization,
  signIn,
  signOut,
} from "../services/workspace";
import type {
  Organization,
  OrganizationInput,
  Session,
} from "../services/workspace";
import { DesignFactorsPanel } from "./DesignFactorsPanel";
import { EvaluationView } from "./EvaluationView";
import { ImprovementView } from "./ImprovementView";
import { ReportsView } from "./ReportsView";

function readField(values: FormData, field: string) {
  return String(values.get(field) ?? "").trim();
}

function RequestError({ error, message }: { error: unknown; message: string }) {
  return (
    <p className="workspace-error" role="alert">
      {errorMessage(error, message)}
    </p>
  );
}

function AccessForm({ session }: { session: Session }) {
  const [register, setRegister] = useState(false);
  const cache = useQueryClient();
  const access = useMutation({
    gcTime: 0,
    mutationFn: (credentials: Record<string, string>) =>
      signIn(session.csrfToken, credentials, register),
    onSuccess: (nextSession) => cache.setQueryData(["session"], nextSession),
  });

  const enterDemo = useMutation({
    gcTime: 0,
    mutationFn: () => demoAccess(session.csrfToken),
    onSuccess: async (nextSession) => {
      cache.setQueryData(["session"], nextSession);
      await cache.invalidateQueries({ queryKey: ["dashboard"] });
      await cache.invalidateQueries({ queryKey: ["workspace"] });
      window.location.hash = "#inicio";
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const username = readField(values, "username");
    const password = String(values.get("password") ?? "");
    const confirmation = String(values.get("confirmation") ?? "");
    access.mutate(
      register
        ? { username, password1: password, password2: confirmation }
        : { username, password },
    );
  }

  return (
    <div className="access-grid">
      <section className="workspace-panel demo-callout">
        <p className="eyebrow">EXPOSICIÓN EN VIVO · CASO PRECARGADO</p>
        <h2>
          <Building2 size={20} style={{ verticalAlign: "text-bottom" }} />{" "}
          Financiera Amazónica S.A.
        </h2>
        <p className="muted-note">
          Accede en un clic al caso empresarial realista del sector financiero /
          microfinanzas en Perú: Factores de Diseño DF1–DF10 configurados, 16
          objetivos COBIT 2019 evaluados, evidencias verificables, brechas en
          BAI06/DSS04/APO13 y Plan de Mejora listo para exportar a Word y PDF.
        </p>
        <button
          type="button"
          className="button button-primary"
          disabled={enterDemo.isPending || access.isPending}
          onClick={() => enterDemo.mutate()}
        >
          <Sparkles size={17} />
          {enterDemo.isPending
            ? "Preparando entorno demo…"
            : "Entrar con Caso Demo (Financiera Amazónica S.A.)"}
        </button>
        {enterDemo.isError && (
          <RequestError
            error={enterDemo.error}
            message="No se pudo iniciar la sesión demo."
          />
        )}
        <p className="demo-creds">
          También puedes registrar una nueva cuenta propia o crear nuevas
          organizaciones en tiempo real.
        </p>
      </section>

      <form className="workspace-panel workspace-form" onSubmit={submit}>
        <h2>{register ? "Crear cuenta nueva" : "Iniciar sesión"}</h2>
        <fieldset disabled={access.isPending || enterDemo.isPending}>
          <label>
            Usuario
            <input
              name="username"
              autoComplete="username"
              maxLength={150}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              minLength={register ? 8 : undefined}
              required
            />
          </label>
          {register && (
            <label>
              Confirmar contraseña
              <input
                name="confirmation"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
          )}
          {access.isError && (
            <RequestError
              error={access.error}
              message="No se pudo completar el acceso. Vuelve a intentarlo."
            />
          )}
          <div className="workspace-actions">
            <button className="button button-solid" type="submit">
              {access.isPending
                ? "Enviando…"
                : register
                  ? "Crear cuenta"
                  : "Iniciar sesión"}
            </button>
            <button
              className="button button-outline"
              type="button"
              onClick={() => {
                setRegister(!register);
                access.reset();
              }}
            >
              {register ? "Ya tengo una cuenta" : "Crear una cuenta"}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}

function OrganizationForm({
  organization,
  token,
  onSaved,
  onCancel,
}: {
  organization: Organization | null;
  token: string;
  onSaved: (organization: Organization) => Promise<void>;
  onCancel: () => void;
}) {
  const nameInput = useRef<HTMLInputElement>(null);
  const save = useMutation({
    mutationFn: (input: OrganizationInput) =>
      saveOrganization(token, input, organization?.id),
    onSuccess: onSaved,
  });

  useEffect(() => {
    if (organization) nameInput.current?.focus();
  }, [organization]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({
      name: readField(form, "name"),
      sector: readField(form, "sector"),
      scope: readField(form, "scope"),
      context: readField(form, "context"),
    });
  }

  return (
    <form className="workspace-panel workspace-form" onSubmit={submit}>
      <h2>
        {organization
          ? "Editar caracterización"
          : "Registrar nueva organización"}
      </h2>
      <fieldset disabled={save.isPending}>
        <div className="workspace-fields">
          <label>
            Nombre de la organización
            <input
              ref={nameInput}
              name="name"
              maxLength={160}
              defaultValue={organization?.name}
              placeholder="Ej. Financiera Amazónica S.A."
              required
            />
          </label>
          <label>
            Sector
            <input
              name="sector"
              maxLength={120}
              defaultValue={organization?.sector}
              placeholder="Ej. Sector Financiero / Microfinanzas"
              required
            />
          </label>
        </div>
        <label>
          Alcance de TI
          <textarea
            name="scope"
            rows={2}
            maxLength={4000}
            defaultValue={organization?.scope}
            placeholder="Ej. Gerencia de TI, Banca Digital y Seguridad de la Información"
            required
          />
        </label>
        <label>
          Contexto de la organización (opcional)
          <textarea
            name="context"
            rows={2}
            maxLength={4000}
            defaultValue={organization?.context}
            placeholder="Regulación aplicable, transformación digital, retos operativos…"
          />
        </label>
        {save.isError && (
          <RequestError
            error={save.error}
            message="No se pudo guardar la caracterización."
          />
        )}
        <div className="workspace-actions">
          <button className="button button-solid" type="submit">
            {save.isPending ? "Guardando…" : "Guardar caracterización"}
          </button>
          {organization && (
            <button
              className="button button-outline"
              type="button"
              onClick={onCancel}
            >
              Cancelar edición
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}

function Characterization({
  organizations,
  token,
  userId,
}: {
  organizations: Organization[];
  token: string;
  userId: number;
}) {
  const cache = useQueryClient();
  const [editing, setEditing] = useState<Organization | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(
    organizations.length === 0,
  );
  const [selectedId, setSelectedId] = useState<number | null>(
    organizations[0]?.id ?? null,
  );
  const [savedName, setSavedName] = useState("");
  const [formVersion, setFormVersion] = useState(0);

  const activeOrg =
    organizations.find((o) => o.id === selectedId) ?? organizations[0] ?? null;

  async function onSaved(organization: Organization) {
    await cache.invalidateQueries({
      queryKey: ["workspace", userId, "organizations"],
    });
    setSavedName(organization.name);
    setSelectedId(organization.id);
    setEditing(null);
    setShowCreateForm(false);
    setFormVersion((version) => version + 1);
  }

  return (
    <div className="cobit-module stack-gap">
      {savedName && (
        <p className="workspace-success" aria-live="polite">
          Caracterización guardada para {savedName}.
        </p>
      )}

      <section className="workspace-panel">
        <div className="panel-head-row">
          <div>
            <h2>Mis organizaciones ({organizations.length})</h2>
            <p className="muted-note">
              Selecciona una organización para configurar sus Factores de Diseño
              COBIT 2019 o registra una nueva entidad.
            </p>
          </div>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              setEditing(null);
              setShowCreateForm((v) => !v);
            }}
          >
            {showCreateForm ? "Ocultar formulario" : "+ Nueva organización"}
          </button>
        </div>

        {organizations.length ? (
          <ul className="workspace-list">
            {organizations.map((organization) => (
              <li
                key={organization.id}
                className={
                  activeOrg?.id === organization.id
                    ? "org-row is-active"
                    : "org-row"
                }
              >
                <div>
                  <strong>{organization.name}</strong>
                  <p>
                    {organization.sector} · {organization.scope}
                  </p>
                </div>
                <div className="workspace-actions">
                  <button
                    className={
                      activeOrg?.id === organization.id
                        ? "button button-solid button-sm"
                        : "button button-outline button-sm"
                    }
                    type="button"
                    onClick={() => setSelectedId(organization.id)}
                  >
                    {activeOrg?.id === organization.id
                      ? "Seleccionada"
                      : "Configurar DF1–DF10"}
                  </button>
                  <button
                    className="button button-outline button-sm"
                    type="button"
                    aria-label={`Editar ${organization.name}`}
                    onClick={() => {
                      setSavedName("");
                      setEditing(organization);
                      setShowCreateForm(true);
                    }}
                  >
                    Editar perfil
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted-note">
            Cuando guardes una caracterización, aparecerá aquí.
          </p>
        )}
      </section>

      {(showCreateForm || editing) && (
        <OrganizationForm
          key={editing?.id ?? `new-${formVersion}`}
          organization={editing}
          token={token}
          onSaved={onSaved}
          onCancel={() => {
            setEditing(null);
            setShowCreateForm(false);
          }}
        />
      )}

      {activeOrg && (
        <DesignFactorsPanel
          key={activeOrg.id}
          organizationId={activeOrg.id}
          organizationName={activeOrg.name}
          token={token}
        />
      )}
    </div>
  );
}

function SignedInWorkspace({
  session,
  screen,
}: {
  session: Session & { user: NonNullable<Session["user"]> };
  screen: string;
}) {
  const cache = useQueryClient();
  const userId = session.user.id;
  const organizations = useQuery({
    queryKey: ["workspace", userId, "organizations"],
    queryFn: ({ signal }) => fetchOrganizations(signal),
    retry: false,
  });
  const endSession = useMutation({
    mutationFn: () => signOut(session.csrfToken),
    onSuccess: async (nextSession) => {
      await cache.cancelQueries({ queryKey: ["workspace"] });
      cache.removeQueries({ queryKey: ["workspace"] });
      cache.removeQueries({ queryKey: ["dashboard"] });
      cache.setQueryData(["session"], nextSession);
    },
  });

  return (
    <>
      <div className="workspace-account no-print">
        <span>
          Sesión activa: <strong>{session.user.username}</strong>
        </span>
        <button
          className="button button-outline button-sm"
          type="button"
          disabled={endSession.isPending}
          onClick={() => endSession.mutate()}
        >
          <LogOut size={15} />
          Cerrar sesión
        </button>
      </div>
      {endSession.isError && (
        <RequestError
          error={endSession.error}
          message="No se pudo cerrar la sesión."
        />
      )}
      {organizations.isPending && (
        <p className="muted-note">Cargando organizaciones…</p>
      )}
      {organizations.isError && (
        <div className="workspace-panel">
          <RequestError
            error={organizations.error}
            message="No se pudieron cargar las organizaciones."
          />
          <button
            className="button button-outline"
            type="button"
            onClick={() => void organizations.refetch()}
          >
            Reintentar
          </button>
        </div>
      )}
      {organizations.isSuccess && (
        <>
          {screen === "caracterizacion" && (
            <Characterization
              organizations={organizations.data}
              token={session.csrfToken}
              userId={userId}
            />
          )}
          {screen === "evaluacion" && (
            <EvaluationView
              organizations={organizations.data}
              token={session.csrfToken}
              userId={userId}
            />
          )}
          {screen === "mejora" && (
            <ImprovementView
              organizations={organizations.data}
              token={session.csrfToken}
              userId={userId}
            />
          )}
          {screen === "reportes" && (
            <ReportsView organizations={organizations.data} userId={userId} />
          )}
        </>
      )}
    </>
  );
}

export function Workspace({ screen }: { screen: string }) {
  const session = useQuery({
    queryKey: ["session"],
    queryFn: ({ signal }) => fetchSession(signal),
    retry: false,
  });

  if (session.isPending)
    return <p className="muted-note">Consultando sesión…</p>;
  if (session.isError) {
    return (
      <div className="workspace-panel">
        <RequestError
          error={session.error}
          message="No se pudo conectar con el servicio de cuentas."
        />
        <button
          className="button button-outline"
          type="button"
          onClick={() => void session.refetch()}
        >
          Reintentar
        </button>
      </div>
    );
  }
  const { user, csrfToken } = session.data;
  return user ? (
    <SignedInWorkspace
      key={user.id}
      session={{ user, csrfToken }}
      screen={screen}
    />
  ) : (
    <AccessForm session={session.data} />
  );
}

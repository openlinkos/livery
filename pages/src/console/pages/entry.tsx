import {
  Button,
  Checkbox,
  CodeBlock,
  EmptyState,
  Field,
  Form,
  Inline,
  Link,
  OneTimeCodeInput,
  Page,
  PageHeader,
  SecretInput,
  Section,
  Stack,
  TextInput,
} from "@openlinkos/livery";
import { type ReactNode, useState } from "react";
import { useWords } from "../copy.ts";
import { entryWords } from "../words/entry.ts";

interface EntryProps {
  readonly title: string;
  readonly text: string;
  readonly children: ReactNode;
}

/** A page before a person is inside: one question, and nothing beside it. */
function Entry({ title, text, children }: EntryProps) {
  const { product } = useWords(entryWords);
  return (
    <Page width="narrow" brand={product} header={<PageHeader title={title} description={text} />}>
      {children}
    </Page>
  );
}

export interface SignInPageProps {
  readonly defaultEmail?: string;
  readonly refused?: boolean;
  readonly busy?: boolean;
  readonly onSignIn: (data: FormData) => void;
}

export function SignInPage(props: SignInPageProps) {
  const { defaultEmail = "", refused = false, busy = false, onSignIn } = props;
  const words = useWords(entryWords);
  return (
    <Entry title={words.signIn} text={words.signInText}>
      <Form
        onSubmit={onSignIn}
        error={refused ? words.refused : undefined}
        actions={
          <>
            <Button submit intent="primary" busy={busy}>
              {words.signIn}
            </Button>
            <Link href="/reset">{words.forgot}</Link>
          </>
        }
      >
        <Field label={words.email} required>
          <TextInput
            type="email"
            name="email"
            autoComplete="username"
            defaultValue={defaultEmail}
          />
        </Field>
        <Field label={words.password} required>
          <SecretInput name="password" />
        </Field>
        <Checkbox name="stay" label={words.stay} />
      </Form>
      <Button icon="organization" href="/sign-in/company">
        {words.single}
      </Button>
    </Entry>
  );
}

export interface SecondFactorPageProps {
  readonly refused?: boolean;
  readonly onEnter: (code: string) => void;
}

export function SecondFactorPage({ refused = false, onEnter }: SecondFactorPageProps) {
  const words = useWords(entryWords);
  return (
    <Entry title={words.secondTitle} text={words.secondText}>
      <Form
        onSubmit={(data) => onEnter(String(data.get("code")))}
        actions={
          <>
            <Button submit intent="primary">
              {words.next}
            </Button>
            <Link href="/sign-in">{words.otherAccount}</Link>
          </>
        }
      >
        <Field label={words.code} error={refused ? words.codeWrong : undefined} required>
          <OneTimeCodeInput name="code" onValueCommit={onEnter} />
        </Field>
        <Checkbox name="trust" label={words.trust} />
      </Form>
      <Link href="/sign-in/recovery">{words.otherWay}</Link>
    </Entry>
  );
}

const strengthOf = (password: string) =>
  password.length < 12 ? "weak" : password.length < 20 ? "fair" : "strong";

export function SetupPage({ onCreate }: { readonly onCreate: (data: FormData) => void }) {
  const words = useWords(entryWords);
  const [password, setPassword] = useState("");
  return (
    <Entry title={words.setupTitle} text={words.setupText}>
      <Form
        onSubmit={onCreate}
        actions={
          <Button submit intent="primary">
            {words.create}
          </Button>
        }
      >
        <Stack gap="section">
          <Section title={words.workspacePart}>
            <Field label={words.workspace} required>
              <TextInput name="workspace" autoComplete="organization" />
            </Field>
            <Field label={words.address} required>
              <TextInput name="address" suffix=".example.com" />
            </Field>
          </Section>
          <Section title={words.you}>
            <Field label={words.name} required>
              <TextInput name="name" autoComplete="name" />
            </Field>
            <Field label={words.email} required>
              <TextInput type="email" name="email" autoComplete="username" />
            </Field>
            <Field label={words.newPassword} help={words.passwordHelp} required>
              <SecretInput
                name="password"
                autoComplete="new-password"
                generate
                value={password}
                onValueChange={setPassword}
                strength={password ? strengthOf(password) : undefined}
              />
            </Field>
          </Section>
        </Stack>
      </Form>
    </Entry>
  );
}

export interface RecoveryCodesPageProps {
  readonly codes: string;
  readonly onDone: () => void;
}

/** The last step of setting up a second factor. */
export function RecoveryCodesPage({ codes, onDone }: RecoveryCodesPageProps) {
  const words = useWords(entryWords);
  const [missing, setMissing] = useState(false);
  return (
    <Entry title={words.codesTitle} text={words.codesText}>
      <CodeBlock title={words.codes} code={codes} />
      <Form
        onSubmit={(data) => (data.has("kept") ? onDone() : setMissing(true))}
        actions={
          <Button submit intent="primary">
            {words.next}
          </Button>
        }
      >
        <Field label={words.before} error={missing ? words.codesMissing : undefined}>
          <Checkbox name="kept" label={words.codesKept} onValueChange={() => setMissing(false)} />
        </Field>
      </Form>
    </Entry>
  );
}

export interface JoinPageProps {
  readonly email: string;
  readonly onJoin: (data: FormData) => void;
}

export function JoinPage({ email, onJoin }: JoinPageProps) {
  const words = useWords(entryWords);
  const [password, setPassword] = useState("");
  return (
    <Entry title={words.joinTitle} text={words.joinText}>
      <Form
        onSubmit={onJoin}
        actions={
          <Button submit intent="primary">
            {words.join}
          </Button>
        }
      >
        <Field label={words.email}>
          <TextInput type="email" name="email" autoComplete="username" readOnly value={email} />
        </Field>
        <Field label={words.name} required>
          <TextInput name="name" autoComplete="name" />
        </Field>
        <Field label={words.newPassword} help={words.passwordHelp} required>
          <SecretInput
            name="password"
            autoComplete="new-password"
            value={password}
            onValueChange={setPassword}
            strength={password ? strengthOf(password) : undefined}
          />
        </Field>
      </Form>
    </Entry>
  );
}

export interface NoticePageProps {
  readonly about: "expired" | "verified" | "sent";
  /** Sends the mail once more. */
  readonly onSendAgain?: () => void;
}

/** What there is to say when a link from a mail is opened, and there is nothing to enter. */
export function NoticePage({ about, onSendAgain }: NoticePageProps) {
  const words = useWords(entryWords);
  const { product } = words;
  if (about === "expired") {
    return (
      <Page width="narrow" brand={product}>
        <EmptyState
          reason="not-found"
          title={words.goneTitle}
          description={words.goneText}
          actions={<Button href="/sign-in">{words.toSignIn}</Button>}
        />
      </Page>
    );
  }
  const verified = about === "verified";
  return (
    <Page
      width="narrow"
      brand={product}
      header={
        <PageHeader
          icon={verified ? "success" : "mail"}
          title={verified ? words.verifiedTitle : words.sentTitle}
          description={verified ? words.verifiedText : words.sentText}
        />
      }
    >
      {verified ? (
        <Button intent="primary" href="/">
          {words.toConsole}
        </Button>
      ) : (
        <Inline>
          <Button onPress={onSendAgain}>{words.again}</Button>
          <Link href="/sign-in">{words.back}</Link>
        </Inline>
      )}
    </Page>
  );
}

export function ResetPage({ onSend }: { readonly onSend: (email: string) => void }) {
  const words = useWords(entryWords);
  return (
    <Entry title={words.resetTitle} text={words.resetText}>
      <Form
        onSubmit={(data) => onSend(String(data.get("email")))}
        actions={
          <>
            <Button submit intent="primary">
              {words.send}
            </Button>
            <Link href="/sign-in">{words.back}</Link>
          </>
        }
      >
        <Field label={words.email} required>
          <TextInput type="email" name="email" autoComplete="username" />
        </Field>
      </Form>
    </Entry>
  );
}

export interface NewPasswordPageProps {
  readonly defaultPassword?: string;
  readonly onSet: (password: string) => void;
}

export function NewPasswordPage({ defaultPassword = "", onSet }: NewPasswordPageProps) {
  const words = useWords(entryWords);
  const [password, setPassword] = useState(defaultPassword);
  const [weak, setWeak] = useState(false);
  return (
    <Entry title={words.freshTitle} text={words.freshText}>
      <Form
        onSubmit={() => {
          const isWeak = strengthOf(password) === "weak";
          setWeak(isWeak);
          if (!isWeak) onSet(password);
        }}
        actions={
          <Button submit intent="primary">
            {words.set}
          </Button>
        }
      >
        <Field
          label={words.newPassword}
          help={words.passwordHelp}
          error={weak ? words.weak : undefined}
          required
        >
          <SecretInput
            name="password"
            autoComplete="new-password"
            generate
            value={password}
            onValueChange={(value) => {
              setPassword(value);
              setWeak(false);
            }}
            strength={password ? strengthOf(password) : undefined}
          />
        </Field>
      </Form>
    </Entry>
  );
}

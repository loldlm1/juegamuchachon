#!/usr/bin/env python3
"""Prepare private selected-target defaults locally; never deploys or executes .envrc."""
import argparse
import json
import os
from pathlib import Path
import re
import shlex
import stat

ALLOWED = {'ADMIN_USER', 'ADMIN_PASSWORD', 'GMAIL_SMTP_APP', 'STAGING_SMTP_PASSWORD_APP',
           'PRODUCTION_SMTP_PASSWORD_APP', 'SMTP_RECIPIENT_ALLOWLIST'}
HOSTS = {'staging': 'juegamuchachon-staging.duckdns.org', 'production': 'juegamuchachon.duckdns.org'}
EMAIL = re.compile(r'[^@,;\s]+@[^@,;\s]+\Z')
KEY = re.compile(r'[A-Z][A-Z0-9_]*\Z')
APP_PASSWORD = re.compile(r'[A-Za-z0-9]{16}\Z')


class PreparationError(Exception):
    """Fixed, non-sensitive operator failure codes only."""


def private_read(path, optional=False):
    path = Path(path)
    try:
        details = path.lstat()
    except FileNotFoundError:
        if optional: return None
        raise PreparationError('private_input_required')
    except PermissionError:
        if optional: return None
        raise PreparationError('private_input_unreadable') from None
    if not stat.S_ISREG(details.st_mode) or details.st_uid != os.geteuid() or details.st_size > 65536:
        raise PreparationError('unsafe_private_input')
    if not details.st_mode & 0o400 or not os.access(path, os.R_OK):
        if optional: return None
        raise PreparationError('private_input_unreadable')
    if details.st_mode & 0o077:
        raise PreparationError('private_input_permissions')
    try:
        descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
        with os.fdopen(descriptor) as stream:
            opened = os.fstat(stream.fileno())
            if (opened.st_ino, opened.st_dev) != (details.st_ino, details.st_dev):
                raise PreparationError('private_input_changed')
            return stream.read(65537)
    except PermissionError:
        if optional: return None
        raise PreparationError('private_input_unreadable')


def local_assignments(text):
    values = {}
    for line in (text or '').splitlines():
        line = line.strip()
        if not line or line.startswith('#'): continue
        if line.startswith('export '): line = line[7:].lstrip()
        name, separator, raw = line.partition('=')
        if not separator or not KEY.fullmatch(name):
            raise PreparationError('unsupported_local_assignment')
        if name not in ALLOWED: continue
        if name in values: raise PreparationError('duplicate_local_assignment')
        literal = len(raw) >= 2 and raw.startswith("'") and raw.endswith("'") and "'" not in raw[1:-1]
        if not literal and ('$' in raw or '`' in raw):
            raise PreparationError('unsupported_local_expansion')
        try: parts = shlex.split(raw, comments=False, posix=True)
        except ValueError: raise PreparationError('unsupported_local_assignment') from None
        if len(parts) > 1 and parts[1].startswith('#'): parts = parts[:1]
        if len(parts) != 1 or any(ord(c) < 32 or ord(c) == 127 for c in parts[0]):
            raise PreparationError('invalid_local_value')
        values[name] = parts[0]
    return values


def existing_assignments(text):
    values = {}
    for line in text.splitlines():
        if not line or line.startswith('#'): continue
        key, separator, value = line.partition('=')
        if not separator or not KEY.fullmatch(key) or key in values or '\r' in value:
            raise PreparationError('invalid_existing_configuration')
        values[key] = value
    return values


def address(value):
    return isinstance(value, str) and 3 <= len(value.encode()) <= 160 and bool(EMAIL.fullmatch(value))


def real_recipient(value):
    if not address(value): return False
    domain = value.lower().split('@')[1]
    return '.' in domain and not domain.endswith(('.test', '.invalid', '.example', '.localhost')) and not any(
        domain == suffix or domain.endswith('.' + suffix)
        for suffix in ['example.com', 'example.net', 'example.org', 'localhost'])


def render(original, updates, removed):
    lines, seen = [], set()
    for line in original.splitlines(keepends=True):
        key = line.partition('=')[0]
        if key in removed: continue
        if key in updates:
            lines.append(key + '=' + updates[key] + '\n'); seen.add(key)
        else: lines.append(line)
    if lines and not lines[-1].endswith('\n'): lines[-1] += '\n'
    for key, value in updates.items():
        if key not in seen: lines.append(key + '=' + value + '\n')
    return ''.join(lines)


def prepare(environment, existing, defaults, output, overrides=None, mode=None, initial_setup=False):
    if environment not in HOSTS or mode not in [None, 'fake', 'smtp']:
        raise PreparationError('invalid_selected_environment_or_mode')
    original = private_read(existing)
    deployed = existing_assignments(original)
    if deployed.get('APP_ENV') != environment or deployed.get('PHX_HOST') != HOSTS[environment]:
        raise PreparationError('selected_environment_mismatch')
    supplied = local_assignments(private_read(defaults, optional=True))
    if overrides is not None: supplied.update(local_assignments(private_read(overrides)))
    email, password = supplied.get('ADMIN_USER'), supplied.get('ADMIN_PASSWORD')
    owner = None
    if email is not None or password is not None:
        if not address(email) or not isinstance(password, str) or len(password) < 12 or len(password.encode()) > 72:
            raise PreparationError('invalid_owner_inputs')
        email = email.lower()
        if deployed.get('OWNER_EMAIL') and deployed['OWNER_EMAIL'].lower() != email:
            raise PreparationError('owner_identity_conflict')
        owner = {'email': email, 'password': password}
    elif not address(deployed.get('OWNER_EMAIL')) and (initial_setup or supplied or mode is not None):
        raise PreparationError('owner_inputs_required')
    selected_mode = mode or deployed.get('MAIL_DELIVERY_MODE', 'fake')
    if selected_mode not in ['fake', 'smtp']: raise PreparationError('invalid_delivery_mode')
    sender = supplied.get('GMAIL_SMTP_APP', deployed.get('MAIL_FROM', 'no-reply@juegamuchachon.invalid'))
    if not address(sender): raise PreparationError('invalid_sender')
    sender = sender.lower()
    credential = 'STAGING_SMTP_PASSWORD_APP' if environment == 'staging' else 'PRODUCTION_SMTP_PASSWORD_APP'
    smtp_password = supplied.get(credential)
    if smtp_password is not None:
        smtp_password = smtp_password.replace(' ', '')
        if not APP_PASSWORD.fullmatch(smtp_password): raise PreparationError('invalid_smtp_credential')
    updates = {'MAIL_DELIVERY_MODE': selected_mode, 'MAIL_FROM': sender}
    if owner: updates['OWNER_EMAIL'] = email
    removed = set()
    if selected_mode == 'smtp':
        smtp_password = smtp_password or deployed.get('SMTP_PASSWORD')
        if not sender.endswith('@gmail.com') or not isinstance(smtp_password, str) or not APP_PASSWORD.fullmatch(smtp_password):
            raise PreparationError('smtp_credentials_required')
        updates.update(SMTP_USERNAME=sender, SMTP_PASSWORD=smtp_password)
        if environment == 'staging':
            raw = supplied.get('SMTP_RECIPIENT_ALLOWLIST', deployed.get('SMTP_RECIPIENT_ALLOWLIST', ''))
            recipients = list(dict.fromkeys(value.strip().lower() for value in raw.split(',')))
            if not 1 <= len(recipients) <= 20 or len(raw) > 5120 or not all(real_recipient(value) for value in recipients):
                raise PreparationError('staging_recipients_required')
            updates['SMTP_RECIPIENT_ALLOWLIST'] = ','.join(recipients)
        else: removed.add('SMTP_RECIPIENT_ALLOWLIST')
    else: removed.update(['SMTP_USERNAME', 'SMTP_PASSWORD', 'SMTP_RECIPIENT_ALLOWLIST'])
    candidate = original if not supplied and mode is None else render(original, updates, removed)
    output, created, made_directory = Path(output), [], False
    try:
        output.mkdir(mode=0o700); made_directory = True
        records = [('app.env', candidate)] + ([('bootstrap.json', json.dumps(owner) + '\n')] if owner else [])
        for name, content in records:
            path = output / name
            descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
            created.append(path)
            with os.fdopen(descriptor, 'w') as stream:
                stream.write(content); stream.flush(); os.fsync(stream.fileno())
        directory = os.open(output, os.O_RDONLY | os.O_DIRECTORY)
        try: os.fsync(directory)
        finally: os.close(directory)
    except BaseException:
        for path in created: path.unlink(missing_ok=True)
        if made_directory:
            try: output.rmdir()
            except OSError: pass
        raise PreparationError('private_output_unavailable') from None
    return {'ok': True, 'environment': environment, 'mail_mode': selected_mode,
            'owner_payload_prepared': owner is not None, 'deployed': False}


class Parser(argparse.ArgumentParser):
    def error(self, _message): raise PreparationError('invalid_arguments')


def main():
    try:
        parser = Parser(description=__doc__)
        parser.add_argument('--environment', required=True, choices=HOSTS)
        parser.add_argument('--existing', required=True)
        parser.add_argument('--defaults', default='.envrc')
        parser.add_argument('--overrides')
        parser.add_argument('--output', required=True)
        parser.add_argument('--mode', choices=['fake', 'smtp'])
        parser.add_argument('--initial-setup', action='store_true', help='Require owner input for a new installation.')
        args = parser.parse_args()
        print(json.dumps(prepare(args.environment, args.existing, args.defaults, args.output, args.overrides, args.mode, args.initial_setup)))
        return 0
    except PreparationError as error:
        print(json.dumps({'ok': False, 'error': str(error)})); return 1
    except Exception:
        print(json.dumps({'ok': False, 'error': 'private_preparation_failed'})); return 1


if __name__ == '__main__': raise SystemExit(main())

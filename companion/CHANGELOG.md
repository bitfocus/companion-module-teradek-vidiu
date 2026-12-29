# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- Hostnames can be used as the address.

### Changed

- Moved to the current Companion module API.
- The password is kept with the other secrets in Companion.

### Fixed

- The module logs in again by itself after the VidiU was off, restarted or ended the session.
- The toggle actions and feedbacks no longer stop the module before the status is known.
- The connection status shows when the password is wrong or the VidiU does not answer.
- The colours of a new feedback work without choosing them first.

## [1.0.5]

- Last release for Companion 2.

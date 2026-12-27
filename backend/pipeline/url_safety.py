"""Keep the server from fetching addresses inside its own network.

The check runs when the connection is opened, on the address that is then used. A redirect or a DNS
answer that changes between two lookups therefore cannot get around it.
"""

import ipaddress
import socket
import ssl
import time
from collections.abc import Collection
from urllib.parse import SplitResult, urlsplit

import httpcore2

ALLOWED_PORTS = {"http": 80, "https": 443}
_NAT64 = ipaddress.ip_network("64:ff9b::/96")
_PUBLIC_IPV6 = ipaddress.ip_network("2000::/3")  # the only range with public hosts


class UnsafeUrl(Exception):
    """The URL is not allowed. The message is safe to show."""


class AddressPolicy:
    def __init__(self, allow: Collection[tuple[str, int]] = ()) -> None:
        """`allow` lists extra (host, port) pairs. Tests use it to reach a local server."""
        self._allow = frozenset(allow)

    def check_url(self, url: str) -> SplitResult:
        try:
            parts = urlsplit(url.strip())
            port = parts.port
        except ValueError as error:
            raise UnsafeUrl("The link is not valid.") from error
        if parts.scheme not in ALLOWED_PORTS:
            raise UnsafeUrl("Only http and https links are allowed.")
        if not parts.hostname:
            raise UnsafeUrl("The link has no host name.")
        if parts.username or parts.password:
            raise UnsafeUrl("Links with a user name or password are not allowed.")
        if (parts.hostname, port) in self._allow:
            return parts
        if port not in (None, ALLOWED_PORTS[parts.scheme]):
            raise UnsafeUrl("Only the standard web ports are allowed.")
        return parts

    def resolve(self, host: str, port: int) -> str:
        """Look up a host and return one address, but only if all its addresses are public."""
        try:
            found = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
        except (OSError, UnicodeError) as error:
            raise UnsafeUrl(f"The host {host} was not found.") from error
        addresses = [str(entry[4][0]) for entry in found]
        if (host, port) not in self._allow and not all(is_public(address) for address in addresses):
            raise UnsafeUrl(f"The host {host} is not on the public internet.")
        return addresses[0]


def is_public(address: str) -> bool:
    ip = ipaddress.ip_address(address.split("%")[0])
    if isinstance(ip, ipaddress.IPv6Address):
        # These IPv6 forms carry an IPv4 address, which is the one that would be reached.
        embedded = ip.ipv4_mapped or ip.sixtofour or (ip.teredo[1] if ip.teredo else None)
        if ip in _NAT64:
            embedded = ipaddress.IPv4Address(int(ip) & 0xFFFFFFFF)
        if embedded:
            return is_public(str(embedded))
        if ip not in _PUBLIC_IPV6:
            return False
    return ip.is_global and not ip.is_multicast


class GuardedBackend(httpcore2.SyncBackend):
    """Opens connections only to addresses that the policy has approved, and ends them in time."""

    def __init__(self, policy: AddressPolicy, deadline: float) -> None:
        """`deadline` is a value of `time.monotonic()`."""
        self._policy = policy
        self._deadline = deadline

    def connect_tcp(
        self, host: str, port: int, timeout: float | None = None, **options
    ) -> httpcore2.NetworkStream:
        address = self._policy.resolve(host, port)
        limit = _time_left(self._deadline, timeout)
        return _TimedStream(super().connect_tcp(address, port, limit, **options), self._deadline)


class _TimedStream(httpcore2.NetworkStream):
    """A connection with a deadline. A timeout alone starts again with every byte that arrives."""

    def __init__(self, stream: httpcore2.NetworkStream, deadline: float) -> None:
        self._stream = stream
        self._deadline = deadline

    def read(self, max_bytes: int, timeout: float | None = None) -> bytes:
        return self._stream.read(max_bytes, _time_left(self._deadline, timeout))

    def write(self, buffer: bytes, timeout: float | None = None) -> None:
        self._stream.write(buffer, _time_left(self._deadline, timeout))

    def close(self) -> None:
        self._stream.close()

    def start_tls(
        self,
        ssl_context: ssl.SSLContext,
        server_hostname: str | None = None,
        timeout: float | None = None,
    ) -> httpcore2.NetworkStream:
        limit = _time_left(self._deadline, timeout)
        stream = self._stream.start_tls(ssl_context, server_hostname, limit)
        return _TimedStream(stream, self._deadline)

    def get_extra_info(self, info: str) -> object:
        return self._stream.get_extra_info(info)


def _time_left(deadline: float, timeout: float | None) -> float:
    left = deadline - time.monotonic()
    if left <= 0:
        raise httpcore2.ReadTimeout("The deadline has passed.")
    return left if timeout is None else min(left, timeout)

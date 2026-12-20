# Local and S3-compatible durable storage for uploaded original files.

from pathlib import Path

import boto3

from app.core.config import get_settings


def _object_key(user_id: str, workspace_id: str, filename: str) -> str:
    # Keep object names isolated by user and workspace.
    return f"{user_id}/{workspace_id}/{filename}"


def save_document(user_id: str, workspace_id: str, filename: str, content: bytes) -> str:
    # Store the original locally or in configured S3-compatible object storage.
    settings = get_settings()
    if settings.storage_backend.lower() != "s3":
        directory = Path(settings.upload_directory) / user_id / workspace_id
        directory.mkdir(parents=True, exist_ok=True)
        (directory / filename).write_bytes(content)
        return filename
    if not all((settings.s3_endpoint_url, settings.s3_bucket_name, settings.s3_access_key_id, settings.s3_secret_access_key)):
        raise RuntimeError("S3 storage is selected but its configuration is incomplete")
    client = boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint_url,
        aws_access_key_id=settings.s3_access_key_id,
        aws_secret_access_key=settings.s3_secret_access_key,
        region_name=settings.s3_region,
    )
    key = _object_key(user_id, workspace_id, filename)
    client.put_object(Bucket=settings.s3_bucket_name, Key=key, Body=content)
    return key


def delete_document(user_id: str, workspace_id: str, stored_filename: str) -> None:
    # Delete the original from the same storage backend used during upload.
    settings = get_settings()
    if settings.storage_backend.lower() != "s3":
        path = Path(settings.upload_directory) / user_id / workspace_id / stored_filename
        if path.exists():
            path.unlink()
        return
    if not all((settings.s3_endpoint_url, settings.s3_bucket_name, settings.s3_access_key_id, settings.s3_secret_access_key)):
        raise RuntimeError("S3 storage is selected but its configuration is incomplete")
    client = boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint_url,
        aws_access_key_id=settings.s3_access_key_id,
        aws_secret_access_key=settings.s3_secret_access_key,
        region_name=settings.s3_region,
    )
    client.delete_object(Bucket=settings.s3_bucket_name, Key=stored_filename)

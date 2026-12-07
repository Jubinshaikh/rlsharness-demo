export const sampleCurrent = {
  "version": 2,
  "tables": [
    {
      "name": "documents",
      "rls": true,
      "force_rls": false,
      "access": {
        "authenticated": {
          "superuser": false,
          "bypass_rls": false,
          "owner_privileges": false,
          "schema_usage": true,
          "table_privileges": [
            "DELETE",
            "INSERT",
            "SELECT",
            "UPDATE"
          ]
        },
        "anon": null
      },
      "policies": [
        {
          "name": "documents_add",
          "operation": "INSERT",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": null,
          "check": "(tenant_id = auth.uid())"
        },
        {
          "name": "documents_edit",
          "operation": "UPDATE",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": "(auth.uid() IS NOT NULL)",
          "check": "(tenant_id = auth.uid())"
        },
        {
          "name": "documents_read",
          "operation": "SELECT",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": "(auth.uid() IS NOT NULL)",
          "check": null
        },
        {
          "name": "documents_remove",
          "operation": "DELETE",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": "(tenant_id = auth.uid())",
          "check": null
        }
      ]
    }
  ]
};
export const sampleBaseline = {
  "version": 2,
  "tables": [
    {
      "name": "documents",
      "rls": true,
      "force_rls": false,
      "access": {
        "authenticated": {
          "superuser": false,
          "bypass_rls": false,
          "owner_privileges": false,
          "schema_usage": true,
          "table_privileges": [
            "DELETE",
            "INSERT",
            "SELECT",
            "UPDATE"
          ]
        },
        "anon": null
      },
      "policies": [
        {
          "name": "documents_add",
          "operation": "INSERT",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": null,
          "check": "(tenant_id = auth.uid())"
        },
        {
          "name": "documents_edit",
          "operation": "UPDATE",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": "(tenant_id = auth.uid())",
          "check": "(tenant_id = auth.uid())"
        },
        {
          "name": "documents_read",
          "operation": "SELECT",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": "(tenant_id = auth.uid())",
          "check": null
        },
        {
          "name": "documents_remove",
          "operation": "DELETE",
          "mode": "PERMISSIVE",
          "roles": [
            "authenticated"
          ],
          "using": "(tenant_id = auth.uid())",
          "check": null
        }
      ]
    }
  ]
};

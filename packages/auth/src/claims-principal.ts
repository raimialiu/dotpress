export interface Claim {
  type: string;
  value: string;
}

export class ClaimsPrincipal {
  private _claims: Claim[];
  private _isAuthenticated: boolean;
  private _authenticationType?: string;

  constructor(claims: Claim[] = [], authenticationType?: string) {
    this._claims = claims;
    this._authenticationType = authenticationType;
    this._isAuthenticated = !!authenticationType;
  }

  get isAuthenticated(): boolean {
    return this._isAuthenticated;
  }

  get authenticationType(): string | undefined {
    return this._authenticationType;
  }

  get claims(): ReadonlyArray<Claim> {
    return this._claims;
  }

  findFirst(type: string): string | undefined {
    return this._claims.find((c) => c.type === type)?.value;
  }

  findAll(type: string): string[] {
    return this._claims.filter((c) => c.type === type).map((c) => c.value);
  }

  hasClaim(type: string, value?: string): boolean {
    if (value !== undefined) {
      return this._claims.some((c) => c.type === type && c.value === value);
    }
    return this._claims.some((c) => c.type === type);
  }

  isInRole(role: string): boolean {
    return this.hasClaim('role', role);
  }

  get identity(): string | undefined {
    return this.findFirst('sub') || this.findFirst('nameidentifier');
  }

  get name(): string | undefined {
    return this.findFirst('name') || this.findFirst('email');
  }

  static anonymous(): ClaimsPrincipal {
    return new ClaimsPrincipal();
  }
}

export const ClaimTypes = {
  Sub: 'sub',
  Name: 'name',
  Email: 'email',
  Role: 'role',
  Permission: 'permission',
  NameIdentifier: 'nameidentifier',
} as const;

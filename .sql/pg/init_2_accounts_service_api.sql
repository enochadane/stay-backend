--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5 (Debian 17.5-1.pgdg120+1)
-- Dumped by pg_dump version 17.4 (Homebrew)
\connect accounts_service_api;


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: partnerships; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.partnerships (
    partnership_id integer NOT NULL,
    account_id uuid NOT NULL,
    partner_id integer NOT NULL,
    code character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.partnerships OWNER TO doadmin;

--
-- Name: account_partnerships_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.account_partnerships_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.account_partnerships_id_seq OWNER TO doadmin;

--
-- Name: account_partnerships_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.account_partnerships_id_seq OWNED BY public.partnerships.partnership_id;


--
-- Name: account_terms_agreements; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.account_terms_agreements (
    agreement_id integer NOT NULL,
    account_id uuid NOT NULL,
    terms_id integer NOT NULL,
    doc_version text NOT NULL,
    doc_content text NOT NULL,
    accepted_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.account_terms_agreements OWNER TO doadmin;

--
-- Name: account_terms_agreements_agreement_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.account_terms_agreements_agreement_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.account_terms_agreements_agreement_id_seq OWNER TO doadmin;

--
-- Name: account_terms_agreements_agreement_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.account_terms_agreements_agreement_id_seq OWNED BY public.account_terms_agreements.agreement_id;


--
-- Name: accounts; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.accounts (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    email_address text NOT NULL,
    phone_number text,
    first_name text NOT NULL,
    last_name text NOT NULL,
    date_of_birth date,
    marketing_email_opt_in boolean NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    phone_country_prefix text DEFAULT '+1'::text NOT NULL,
    email_verification_time timestamp with time zone,
    phone_verification_time timestamp with time zone,
    tax_id text,
    chat_token text,
    mfa_enabled boolean DEFAULT false NOT NULL,
    last_login timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    phone_country_code text NOT NULL,
    is_professional_host boolean DEFAULT false NOT NULL
);


ALTER TABLE public.accounts OWNER TO doadmin;

--
-- Name: accounts_favorites; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.accounts_favorites (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    listing_id uuid NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.accounts_favorites OWNER TO doadmin;

--
-- Name: accounts_favorites_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.accounts_favorites_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accounts_favorites_rec_id_seq OWNER TO doadmin;

--
-- Name: accounts_favorites_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.accounts_favorites_rec_id_seq OWNED BY public.accounts_favorites.rec_id;


--
-- Name: accounts_promotions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.accounts_promotions (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    promotion_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.accounts_promotions OWNER TO doadmin;

--
-- Name: accounts_promotions_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.accounts_promotions_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accounts_promotions_rec_id_seq OWNER TO doadmin;

--
-- Name: accounts_promotions_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.accounts_promotions_rec_id_seq OWNED BY public.accounts_promotions.rec_id;


--
-- Name: accounts_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.accounts_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accounts_rec_id_seq OWNER TO doadmin;

--
-- Name: accounts_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.accounts_rec_id_seq OWNED BY public.accounts.rec_id;


--
-- Name: accounts_tiers; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.accounts_tiers (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    tier_id integer NOT NULL,
    status character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.accounts_tiers OWNER TO doadmin;

--
-- Name: accounts_tiers_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.accounts_tiers_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accounts_tiers_rec_id_seq OWNER TO doadmin;

--
-- Name: accounts_tiers_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.accounts_tiers_rec_id_seq OWNED BY public.accounts_tiers.rec_id;


--
-- Name: acuant_transactions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.acuant_transactions (
    rec_id integer NOT NULL,
    transaction_id character varying(255) NOT NULL,
    account_id uuid NOT NULL,
    request_data json NOT NULL,
    status character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.acuant_transactions OWNER TO doadmin;

--
-- Name: acuant_transactions_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.acuant_transactions_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.acuant_transactions_rec_id_seq OWNER TO doadmin;

--
-- Name: acuant_transactions_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.acuant_transactions_rec_id_seq OWNED BY public.acuant_transactions.rec_id;


--
-- Name: addresses; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.addresses (
    address_id integer NOT NULL,
    account_id uuid NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    street text NOT NULL,
    city text NOT NULL,
    region text NOT NULL,
    postal_code text NOT NULL,
    country text NOT NULL,
    source text NOT NULL,
    street2 text,
    street3 text
);


ALTER TABLE public.addresses OWNER TO doadmin;

--
-- Name: addresses_address_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.addresses_address_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.addresses_address_id_seq OWNER TO doadmin;

--
-- Name: addresses_address_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.addresses_address_id_seq OWNED BY public.addresses.address_id;


--
-- Name: credentials; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.credentials (
    credentials_id integer NOT NULL,
    account_id uuid NOT NULL,
    identifier_type text NOT NULL,
    identifier text NOT NULL,
    secret text NOT NULL,
    status character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.credentials OWNER TO doadmin;

--
-- Name: credentials_credentials_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.credentials_credentials_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.credentials_credentials_id_seq OWNER TO doadmin;

--
-- Name: credentials_credentials_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.credentials_credentials_id_seq OWNED BY public.credentials.credentials_id;


--
-- Name: emergency_contacts; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.emergency_contacts (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    name text NOT NULL,
    relationship text NOT NULL,
    phone_country_prefix text DEFAULT '+1'::text NOT NULL,
    phone_number text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    phone_country_code text NOT NULL
);


ALTER TABLE public.emergency_contacts OWNER TO doadmin;

--
-- Name: emergency_contacts_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.emergency_contacts_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.emergency_contacts_rec_id_seq OWNER TO doadmin;

--
-- Name: emergency_contacts_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.emergency_contacts_rec_id_seq OWNED BY public.emergency_contacts.rec_id;


--
-- Name: login_history; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.login_history (
    rec_id bigint NOT NULL,
    account_id uuid NOT NULL,
    ip_address inet,
    platform text,
    platform_version text,
    browser text,
    browser_version text,
    device text,
    device_brand text,
    user_agent text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.login_history OWNER TO doadmin;

--
-- Name: login_history_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.login_history_rec_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.login_history_rec_id_seq OWNER TO doadmin;

--
-- Name: login_history_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.login_history_rec_id_seq OWNED BY public.login_history.rec_id;


--
-- Name: partners; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.partners (
    partner_id integer NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text NOT NULL,
    promotional_email_key text
);


ALTER TABLE public.partners OWNER TO doadmin;

--
-- Name: partnerships_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.partnerships_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.partnerships_id_seq OWNER TO doadmin;

--
-- Name: partnerships_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.partnerships_id_seq OWNED BY public.partners.partner_id;


--
-- Name: pms_partners; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.pms_partners (
    pms_id integer NOT NULL,
    pms_name text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text DEFAULT 'active'::text NOT NULL
);


ALTER TABLE public.pms_partners OWNER TO doadmin;

--
-- Name: pms_partners_pms_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.pms_partners_pms_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.pms_partners_pms_id_seq OWNER TO doadmin;

--
-- Name: pms_partners_pms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.pms_partners_pms_id_seq OWNED BY public.pms_partners.pms_id;


--
-- Name: profile_photos; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.profile_photos (
    rec_id integer NOT NULL,
    photo_id uuid NOT NULL,
    account_id uuid NOT NULL,
    size text NOT NULL,
    s3_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.profile_photos OWNER TO doadmin;

--
-- Name: profile_photos_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.profile_photos_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.profile_photos_rec_id_seq OWNER TO doadmin;

--
-- Name: profile_photos_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.profile_photos_rec_id_seq OWNED BY public.profile_photos.rec_id;


--
-- Name: promotions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.promotions (
    promotion_id integer NOT NULL,
    name text NOT NULL,
    email_key text,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.promotions OWNER TO doadmin;

--
-- Name: promotions_promotion_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.promotions_promotion_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.promotions_promotion_id_seq OWNER TO doadmin;

--
-- Name: promotions_promotion_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.promotions_promotion_id_seq OWNED BY public.promotions.promotion_id;


--
-- Name: referral_codes; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.referral_codes (
    code_id integer NOT NULL,
    account_id uuid NOT NULL,
    source_staycash numeric(11,4) NOT NULL,
    target_staycash numeric(11,4) NOT NULL,
    identifier character varying(255) NOT NULL,
    status character varying(255) NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.referral_codes OWNER TO doadmin;

--
-- Name: referral_codes_code_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.referral_codes_code_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.referral_codes_code_id_seq OWNER TO doadmin;

--
-- Name: referral_codes_code_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.referral_codes_code_id_seq OWNED BY public.referral_codes.code_id;


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.schema_migrations (
    version bigint NOT NULL,
    dirty boolean NOT NULL
);


ALTER TABLE public.schema_migrations OWNER TO doadmin;

--
-- Name: schema_seeds; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.schema_seeds (
    version bigint NOT NULL,
    dirty boolean NOT NULL
);


ALTER TABLE public.schema_seeds OWNER TO doadmin;

--
-- Name: service_terms; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.service_terms (
    terms_id integer NOT NULL,
    doc_content text NOT NULL,
    doc_version text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.service_terms OWNER TO doadmin;

--
-- Name: service_terms_terms_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.service_terms_terms_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.service_terms_terms_id_seq OWNER TO doadmin;

--
-- Name: service_terms_terms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.service_terms_terms_id_seq OWNED BY public.service_terms.terms_id;


--
-- Name: verification_tiers; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.verification_tiers (
    tier_id integer NOT NULL,
    locale_key character varying(255) NOT NULL,
    name_en character varying(255) NOT NULL,
    ordinal integer NOT NULL,
    status character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.verification_tiers OWNER TO doadmin;

--
-- Name: verification_tiers_tier_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.verification_tiers_tier_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.verification_tiers_tier_id_seq OWNER TO doadmin;

--
-- Name: verification_tiers_tier_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.verification_tiers_tier_id_seq OWNED BY public.verification_tiers.tier_id;


--
-- Name: account_terms_agreements agreement_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.account_terms_agreements ALTER COLUMN agreement_id SET DEFAULT nextval('public.account_terms_agreements_agreement_id_seq'::regclass);


--
-- Name: accounts rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts ALTER COLUMN rec_id SET DEFAULT nextval('public.accounts_rec_id_seq'::regclass);


--
-- Name: accounts_favorites rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts_favorites ALTER COLUMN rec_id SET DEFAULT nextval('public.accounts_favorites_rec_id_seq'::regclass);


--
-- Name: accounts_promotions rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts_promotions ALTER COLUMN rec_id SET DEFAULT nextval('public.accounts_promotions_rec_id_seq'::regclass);


--
-- Name: accounts_tiers rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts_tiers ALTER COLUMN rec_id SET DEFAULT nextval('public.accounts_tiers_rec_id_seq'::regclass);


--
-- Name: acuant_transactions rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.acuant_transactions ALTER COLUMN rec_id SET DEFAULT nextval('public.acuant_transactions_rec_id_seq'::regclass);


--
-- Name: addresses address_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.addresses ALTER COLUMN address_id SET DEFAULT nextval('public.addresses_address_id_seq'::regclass);


--
-- Name: credentials credentials_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.credentials ALTER COLUMN credentials_id SET DEFAULT nextval('public.credentials_credentials_id_seq'::regclass);


--
-- Name: emergency_contacts rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.emergency_contacts ALTER COLUMN rec_id SET DEFAULT nextval('public.emergency_contacts_rec_id_seq'::regclass);


--
-- Name: login_history rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.login_history ALTER COLUMN rec_id SET DEFAULT nextval('public.login_history_rec_id_seq'::regclass);


--
-- Name: partners partner_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.partners ALTER COLUMN partner_id SET DEFAULT nextval('public.partnerships_id_seq'::regclass);


--
-- Name: partnerships partnership_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.partnerships ALTER COLUMN partnership_id SET DEFAULT nextval('public.account_partnerships_id_seq'::regclass);


--
-- Name: pms_partners pms_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.pms_partners ALTER COLUMN pms_id SET DEFAULT nextval('public.pms_partners_pms_id_seq'::regclass);


--
-- Name: profile_photos rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.profile_photos ALTER COLUMN rec_id SET DEFAULT nextval('public.profile_photos_rec_id_seq'::regclass);


--
-- Name: promotions promotion_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.promotions ALTER COLUMN promotion_id SET DEFAULT nextval('public.promotions_promotion_id_seq'::regclass);


--
-- Name: referral_codes code_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.referral_codes ALTER COLUMN code_id SET DEFAULT nextval('public.referral_codes_code_id_seq'::regclass);


--
-- Name: service_terms terms_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.service_terms ALTER COLUMN terms_id SET DEFAULT nextval('public.service_terms_terms_id_seq'::regclass);


--
-- Name: verification_tiers tier_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.verification_tiers ALTER COLUMN tier_id SET DEFAULT nextval('public.verification_tiers_tier_id_seq'::regclass);


--
-- Name: partnerships account_partnerships_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.partnerships
    ADD CONSTRAINT account_partnerships_pkey PRIMARY KEY (partnership_id);


--
-- Name: account_terms_agreements account_terms_agreements_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.account_terms_agreements
    ADD CONSTRAINT account_terms_agreements_pkey PRIMARY KEY (agreement_id);


--
-- Name: accounts accounts_account_id_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_account_id_key UNIQUE (account_id);


--
-- Name: accounts accounts_email_address_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_email_address_key UNIQUE (email_address);


--
-- Name: accounts_favorites accounts_favorites_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts_favorites
    ADD CONSTRAINT accounts_favorites_pkey PRIMARY KEY (rec_id);


--
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (rec_id);


--
-- Name: accounts_promotions accounts_promotions_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts_promotions
    ADD CONSTRAINT accounts_promotions_pkey PRIMARY KEY (rec_id);


--
-- Name: accounts_tiers accounts_tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.accounts_tiers
    ADD CONSTRAINT accounts_tiers_pkey PRIMARY KEY (rec_id);


--
-- Name: acuant_transactions acuant_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.acuant_transactions
    ADD CONSTRAINT acuant_transactions_pkey PRIMARY KEY (rec_id);


--
-- Name: acuant_transactions acuant_transactions_transaction_id_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.acuant_transactions
    ADD CONSTRAINT acuant_transactions_transaction_id_key UNIQUE (transaction_id);


--
-- Name: addresses addresses_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.addresses
    ADD CONSTRAINT addresses_pkey PRIMARY KEY (address_id);


--
-- Name: credentials credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.credentials
    ADD CONSTRAINT credentials_pkey PRIMARY KEY (credentials_id);


--
-- Name: emergency_contacts emergency_contacts_account_id_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.emergency_contacts
    ADD CONSTRAINT emergency_contacts_account_id_key UNIQUE (account_id);


--
-- Name: emergency_contacts emergency_contacts_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.emergency_contacts
    ADD CONSTRAINT emergency_contacts_pkey PRIMARY KEY (rec_id);


--
-- Name: login_history login_history_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.login_history
    ADD CONSTRAINT login_history_pkey PRIMARY KEY (rec_id);


--
-- Name: partners partnerships_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT partnerships_pkey PRIMARY KEY (partner_id);


--
-- Name: pms_partners pms_partners_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.pms_partners
    ADD CONSTRAINT pms_partners_pkey PRIMARY KEY (pms_id);


--
-- Name: profile_photos profile_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.profile_photos
    ADD CONSTRAINT profile_photos_pkey PRIMARY KEY (rec_id);


--
-- Name: profile_photos profile_photos_s3_key_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.profile_photos
    ADD CONSTRAINT profile_photos_s3_key_key UNIQUE (s3_key);


--
-- Name: promotions promotions_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.promotions
    ADD CONSTRAINT promotions_pkey PRIMARY KEY (promotion_id);


--
-- Name: referral_codes referral_codes_identifier_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.referral_codes
    ADD CONSTRAINT referral_codes_identifier_key UNIQUE (identifier);


--
-- Name: referral_codes referral_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.referral_codes
    ADD CONSTRAINT referral_codes_pkey PRIMARY KEY (code_id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: schema_seeds schema_seeds_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.schema_seeds
    ADD CONSTRAINT schema_seeds_pkey PRIMARY KEY (version);


--
-- Name: service_terms service_terms_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.service_terms
    ADD CONSTRAINT service_terms_pkey PRIMARY KEY (terms_id);


--
-- Name: verification_tiers verification_tiers_locale_key_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.verification_tiers
    ADD CONSTRAINT verification_tiers_locale_key_key UNIQUE (locale_key);


--
-- Name: verification_tiers verification_tiers_ordinal_key; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.verification_tiers
    ADD CONSTRAINT verification_tiers_ordinal_key UNIQUE (ordinal);


--
-- Name: verification_tiers verification_tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.verification_tiers
    ADD CONSTRAINT verification_tiers_pkey PRIMARY KEY (tier_id);


--
-- Name: idx_acc_address_account_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_acc_address_account_id ON public.addresses USING btree (account_id);


--
-- Name: idx_acc_address_account_id_stat; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_acc_address_account_id_stat ON public.addresses USING btree (account_id, status);


--
-- Name: idx_acc_address_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_acc_address_status ON public.addresses USING btree (status);


--
-- Name: idx_ata_account_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_ata_account_id ON public.account_terms_agreements USING btree (account_id);


--
-- Name: idx_cred_account_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_cred_account_id ON public.credentials USING btree (account_id);


--
-- Name: idx_cred_account_id_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_cred_account_id_status ON public.credentials USING btree (account_id, status);


--
-- Name: idx_cred_identifier; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_cred_identifier ON public.credentials USING btree (identifier);


--
-- Name: idx_cred_identifier_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_cred_identifier_status ON public.credentials USING btree (identifier, status);


--
-- Name: idx_emergency_contacts_account_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_emergency_contacts_account_id ON public.emergency_contacts USING btree (account_id);


--
-- Name: idx_emergency_contacts_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_emergency_contacts_status ON public.emergency_contacts USING btree (status);


--
-- Name: idx_login_account_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_login_account_id ON public.login_history USING btree (account_id);


--
-- Name: idx_pms_partners_name; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_pms_partners_name ON public.pms_partners USING btree (pms_name);


--
-- Name: idx_profile_photos_account_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_profile_photos_account_id ON public.profile_photos USING btree (account_id);


--
-- Name: idx_profile_photos_photo_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_profile_photos_photo_id ON public.profile_photos USING btree (photo_id);


--
-- Name: idx_profile_photos_s3_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_profile_photos_s3_key ON public.profile_photos USING btree (s3_key);


--
-- Name: idx_profile_photos_size; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_profile_photos_size ON public.profile_photos USING btree (size);


--
-- Name: idx_profile_photos_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_profile_photos_status ON public.profile_photos USING btree (status);


--
-- PostgreSQL database dump complete
--


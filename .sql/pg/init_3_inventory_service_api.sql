--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5 (Debian 17.5-1.pgdg120+1)
-- Dumped by pg_dump version 17.4 (Homebrew)
\connect inventory_service_api;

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

--
-- Name: address_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.address_id_seq
    START WITH 1000
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.address_id_seq OWNER TO doadmin;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: addresses; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.addresses (
    address_id integer DEFAULT nextval('public.address_id_seq'::regclass) NOT NULL,
    listing_id uuid NOT NULL,
    status text NOT NULL,
    street text NOT NULL,
    city text NOT NULL,
    region text NOT NULL,
    country_code text NOT NULL,
    postal_code text NOT NULL,
    latitude numeric(10,7) NOT NULL,
    longitude numeric(10,7) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    olson_timezone text,
    street2 text,
    street3 text,
    description text
);


ALTER TABLE public.addresses OWNER TO doadmin;

--
-- Name: amenity_categories_category_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.amenity_categories_category_id_seq
    START WITH 1010
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.amenity_categories_category_id_seq OWNER TO doadmin;

--
-- Name: amenity_categories; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.amenity_categories (
    category_id integer DEFAULT nextval('public.amenity_categories_category_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL
);


ALTER TABLE public.amenity_categories OWNER TO doadmin;

--
-- Name: amenity_details_detail_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.amenity_details_detail_id_seq
    START WITH 1070
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.amenity_details_detail_id_seq OWNER TO doadmin;

--
-- Name: amenity_details; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.amenity_details (
    detail_id integer DEFAULT nextval('public.amenity_details_detail_id_seq'::regclass) NOT NULL,
    parent_subcategory_id integer NOT NULL,
    input_type text NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    prompt_en text NOT NULL,
    is_secret boolean DEFAULT false NOT NULL,
    is_for_custom boolean DEFAULT false NOT NULL
);


ALTER TABLE public.amenity_details OWNER TO doadmin;

--
-- Name: amenity_options_option_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.amenity_options_option_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.amenity_options_option_id_seq OWNER TO doadmin;

--
-- Name: amenity_options; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.amenity_options (
    option_id integer DEFAULT nextval('public.amenity_options_option_id_seq'::regclass) NOT NULL,
    parent_detail_id integer NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL,
    description_en text
);


ALTER TABLE public.amenity_options OWNER TO doadmin;

--
-- Name: amenity_subcategories_subcategory_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.amenity_subcategories_subcategory_id_seq
    START WITH 1040
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.amenity_subcategories_subcategory_id_seq OWNER TO doadmin;

--
-- Name: amenity_subcategories; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.amenity_subcategories (
    subcategory_id integer DEFAULT nextval('public.amenity_subcategories_subcategory_id_seq'::regclass) NOT NULL,
    parent_category_id integer NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL
);


ALTER TABLE public.amenity_subcategories OWNER TO doadmin;

--
-- Name: amenity_subdetails_subdetail_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.amenity_subdetails_subdetail_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.amenity_subdetails_subdetail_id_seq OWNER TO doadmin;

--
-- Name: amenity_subdetails; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.amenity_subdetails (
    subdetail_id integer DEFAULT nextval('public.amenity_subdetails_subdetail_id_seq'::regclass) NOT NULL,
    parent_option_locale_key text NOT NULL,
    input_type text NOT NULL,
    locale_key text NOT NULL,
    prompt_en text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.amenity_subdetails OWNER TO doadmin;

--
-- Name: amenity_suboptions_suboption_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.amenity_suboptions_suboption_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.amenity_suboptions_suboption_id_seq OWNER TO doadmin;

--
-- Name: amenity_suboptions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.amenity_suboptions (
    suboption_id integer DEFAULT nextval('public.amenity_suboptions_suboption_id_seq'::regclass) NOT NULL,
    parent_subdetail_locale_key text NOT NULL,
    locale_key text NOT NULL,
    name_en text NOT NULL,
    helper_text_en text,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.amenity_suboptions OWNER TO doadmin;

--
-- Name: bathroom_types_room_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.bathroom_types_room_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bathroom_types_room_id_seq OWNER TO doadmin;

--
-- Name: bathroom_types; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.bathroom_types (
    bathroom_id integer DEFAULT nextval('public.bathroom_types_room_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    ordinal integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL
);


ALTER TABLE public.bathroom_types OWNER TO doadmin;

--
-- Name: bed_types_room_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.bed_types_room_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bed_types_room_id_seq OWNER TO doadmin;

--
-- Name: bed_types; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.bed_types (
    bed_id integer DEFAULT nextval('public.bed_types_room_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    ordinal integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL
);


ALTER TABLE public.bed_types OWNER TO doadmin;

--
-- Name: booking_process_options_option_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.booking_process_options_option_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.booking_process_options_option_id_seq OWNER TO doadmin;

--
-- Name: booking_process_options; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.booking_process_options (
    option_id integer DEFAULT nextval('public.booking_process_options_option_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    type text NOT NULL,
    name_en text NOT NULL,
    ordinal integer NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.booking_process_options OWNER TO doadmin;

--
-- Name: cancellation_policies; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.cancellation_policies (
    cancellation_policy_id integer NOT NULL,
    listing_id uuid NOT NULL,
    custom_policy text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text NOT NULL
);


ALTER TABLE public.cancellation_policies OWNER TO doadmin;

--
-- Name: cancellation_policies_cancellation_policy_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.cancellation_policies_cancellation_policy_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cancellation_policies_cancellation_policy_id_seq OWNER TO doadmin;

--
-- Name: cancellation_policies_cancellation_policy_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.cancellation_policies_cancellation_policy_id_seq OWNED BY public.cancellation_policies.cancellation_policy_id;


--
-- Name: event_parties_event_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.event_parties_event_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.event_parties_event_id_seq OWNER TO doadmin;

--
-- Name: event_parties; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.event_parties (
    event_id integer DEFAULT nextval('public.event_parties_event_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    ordinal integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL
);


ALTER TABLE public.event_parties OWNER TO doadmin;

--
-- Name: property_amenity_details; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_amenity_details (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    amenity_detail_locale_key text NOT NULL,
    input_value text NOT NULL,
    is_secret boolean DEFAULT false NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    input_type text NOT NULL,
    parent_subcategory_locale_key text NOT NULL
);


ALTER TABLE public.property_amenity_details OWNER TO doadmin;

--
-- Name: listing_amenities_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.listing_amenities_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.listing_amenities_rec_id_seq OWNER TO doadmin;

--
-- Name: listing_amenities_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.listing_amenities_rec_id_seq OWNED BY public.property_amenity_details.rec_id;


--
-- Name: municipal_registrations; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.municipal_registrations (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    municipality text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    registration_id text
);


ALTER TABLE public.municipal_registrations OWNER TO doadmin;

--
-- Name: municipal_registrations_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.municipal_registrations_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.municipal_registrations_rec_id_seq OWNER TO doadmin;

--
-- Name: municipal_registrations_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.municipal_registrations_rec_id_seq OWNED BY public.municipal_registrations.rec_id;


--
-- Name: pet_options_option_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.pet_options_option_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.pet_options_option_id_seq OWNER TO doadmin;

--
-- Name: pet_options; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.pet_options (
    option_id integer DEFAULT nextval('public.pet_options_option_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    ordinal integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL,
    type text NOT NULL
);


ALTER TABLE public.pet_options OWNER TO doadmin;

--
-- Name: property_amenities; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_amenities (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    subcategory_locale_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    subcategory_name_en text NOT NULL
);


ALTER TABLE public.property_amenities OWNER TO doadmin;

--
-- Name: property_amenities_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_amenities_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_amenities_rec_id_seq OWNER TO doadmin;

--
-- Name: property_amenities_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_amenities_rec_id_seq OWNED BY public.property_amenities.rec_id;


--
-- Name: property_amenity_subdetails; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_amenity_subdetails (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    parent_option_locale_key text NOT NULL,
    subdetail_locale_key text NOT NULL,
    input_type text NOT NULL,
    input_value text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_amenity_subdetails OWNER TO doadmin;

--
-- Name: property_amenity_subdetails_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_amenity_subdetails_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_amenity_subdetails_rec_id_seq OWNER TO doadmin;

--
-- Name: property_amenity_subdetails_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_amenity_subdetails_rec_id_seq OWNED BY public.property_amenity_subdetails.rec_id;


--
-- Name: property_bathrooms; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_bathrooms (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    status text NOT NULL,
    bathroom_type_key text NOT NULL,
    bathroom_type_quantity integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    display_name text
);


ALTER TABLE public.property_bathrooms OWNER TO doadmin;

--
-- Name: property_bathrooms_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_bathrooms_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_bathrooms_rec_id_seq OWNER TO doadmin;

--
-- Name: property_bathrooms_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_bathrooms_rec_id_seq OWNED BY public.property_bathrooms.rec_id;


--
-- Name: property_bedrooms; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_bedrooms (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    bedroom_id text NOT NULL,
    display_name text NOT NULL,
    status text NOT NULL,
    bed_type_key text NOT NULL,
    bed_type_quantity integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_bedrooms OWNER TO doadmin;

--
-- Name: property_bedrooms_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_bedrooms_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_bedrooms_rec_id_seq OWNER TO doadmin;

--
-- Name: property_bedrooms_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_bedrooms_rec_id_seq OWNED BY public.property_bedrooms.rec_id;


--
-- Name: property_booking_processes; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_booking_processes (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    type text NOT NULL,
    verification_tier text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_booking_processes OWNER TO doadmin;

--
-- Name: property_booking_processes_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_booking_processes_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_booking_processes_rec_id_seq OWNER TO doadmin;

--
-- Name: property_booking_processes_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_booking_processes_rec_id_seq OWNED BY public.property_booking_processes.rec_id;


--
-- Name: property_custom_amenities; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_custom_amenities (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    locale_key text NOT NULL,
    name text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_custom_amenities OWNER TO doadmin;

--
-- Name: property_custom_amenities_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_custom_amenities_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_custom_amenities_rec_id_seq OWNER TO doadmin;

--
-- Name: property_custom_amenities_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_custom_amenities_rec_id_seq OWNED BY public.property_custom_amenities.rec_id;


--
-- Name: property_custom_amenity_details; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_custom_amenity_details (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    parent_custom_amenity_locale_key text NOT NULL,
    amenity_detail_locale_key text NOT NULL,
    input_type text NOT NULL,
    input_value text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_custom_amenity_details OWNER TO doadmin;

--
-- Name: property_custom_amenity_details_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_custom_amenity_details_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_custom_amenity_details_rec_id_seq OWNER TO doadmin;

--
-- Name: property_custom_amenity_details_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_custom_amenity_details_rec_id_seq OWNED BY public.property_custom_amenity_details.rec_id;


--
-- Name: property_date_range_rates; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_date_range_rates (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    start_date timestamp with time zone NOT NULL,
    end_date timestamp with time zone NOT NULL,
    rate_key text NOT NULL,
    value numeric(11,4) NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    flex_cico_days_id integer
);


ALTER TABLE public.property_date_range_rates OWNER TO doadmin;

--
-- Name: property_date_range_rates_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_date_range_rates_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_date_range_rates_rec_id_seq OWNER TO doadmin;

--
-- Name: property_date_range_rates_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_date_range_rates_rec_id_seq OWNED BY public.property_date_range_rates.rec_id;


--
-- Name: property_event_parties; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_event_parties (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    event_party_locale_key text NOT NULL,
    attendees integer NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT property_event_parties_attendees_check CHECK ((attendees > 0))
);


ALTER TABLE public.property_event_parties OWNER TO doadmin;

--
-- Name: property_event_parties_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_event_parties_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_event_parties_rec_id_seq OWNER TO doadmin;

--
-- Name: property_event_parties_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_event_parties_rec_id_seq OWNED BY public.property_event_parties.rec_id;


--
-- Name: property_flex_check_in_check_out_days; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_flex_check_in_check_out_days (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    mon_check_in boolean NOT NULL,
    tues_check_in boolean NOT NULL,
    wed_check_in boolean NOT NULL,
    thurs_check_in boolean NOT NULL,
    fri_check_in boolean NOT NULL,
    sat_check_in boolean NOT NULL,
    sun_check_in boolean NOT NULL,
    mon_check_out boolean NOT NULL,
    tues_check_out boolean NOT NULL,
    wed_check_out boolean NOT NULL,
    thurs_check_out boolean NOT NULL,
    fri_check_out boolean NOT NULL,
    sat_check_out boolean NOT NULL,
    sun_check_out boolean NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_flex_check_in_check_out_days OWNER TO doadmin;

--
-- Name: property_flex_check_in_check_out_days_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_flex_check_in_check_out_days_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_flex_check_in_check_out_days_rec_id_seq OWNER TO doadmin;

--
-- Name: property_flex_check_in_check_out_days_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_flex_check_in_check_out_days_rec_id_seq OWNED BY public.property_flex_check_in_check_out_days.rec_id;


--
-- Name: property_flex_minimum_stays; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_flex_minimum_stays (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    min_days integer NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_flex_minimum_stays OWNER TO doadmin;

--
-- Name: property_flex_minimum_stays_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_flex_minimum_stays_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_flex_minimum_stays_rec_id_seq OWNER TO doadmin;

--
-- Name: property_flex_minimum_stays_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_flex_minimum_stays_rec_id_seq OWNED BY public.property_flex_minimum_stays.rec_id;


--
-- Name: property_listings; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_listings (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    host_id uuid NOT NULL,
    status text NOT NULL,
    requires_municipal_registration boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    title text,
    description text,
    max_guests integer DEFAULT 0 NOT NULL,
    property_type text,
    room_type text,
    currency_code text NOT NULL,
    minimum_stay integer NOT NULL,
    arrival_notice_days integer DEFAULT 0 NOT NULL,
    future_booking_months integer DEFAULT 0 NOT NULL,
    has_been_published boolean DEFAULT false NOT NULL,
    is_suitable_for_children boolean DEFAULT false NOT NULL,
    is_suitable_for_infants boolean DEFAULT false NOT NULL,
    is_smoking_allowed boolean DEFAULT false NOT NULL,
    additional_rules text,
    check_in_time time without time zone DEFAULT '15:00:00'::time without time zone NOT NULL,
    check_out_time time without time zone DEFAULT '11:00:00'::time without time zone NOT NULL,
    check_in_instructions text,
    str_registration text,
    icalendar_export_secret text NOT NULL,
    mat_max_days integer,
    business_tax_id text,
    use_stay_cancellation_policy boolean DEFAULT true,
    third_party_id text,
    provider text,
    booking_duration_type text NOT NULL
);


ALTER TABLE public.property_listings OWNER TO doadmin;

--
-- Name: property_listings_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_listings_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_listings_rec_id_seq OWNER TO doadmin;

--
-- Name: property_listings_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_listings_rec_id_seq OWNED BY public.property_listings.rec_id;


--
-- Name: property_pets; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_pets (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    type text NOT NULL,
    size text NOT NULL,
    quantity integer NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT property_pets_quantity_check CHECK ((quantity > 0))
);


ALTER TABLE public.property_pets OWNER TO doadmin;

--
-- Name: property_pets_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_pets_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_pets_rec_id_seq OWNER TO doadmin;

--
-- Name: property_pets_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_pets_rec_id_seq OWNED BY public.property_pets.rec_id;


--
-- Name: property_photos; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_photos (
    rec_id integer NOT NULL,
    photo_id uuid NOT NULL,
    listing_id uuid NOT NULL,
    size text NOT NULL,
    filename text NOT NULL,
    ordinal integer NOT NULL,
    title_en text,
    description_en text,
    is_cover_photo boolean GENERATED ALWAYS AS ((ordinal = 1)) STORED NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_photos OWNER TO doadmin;

--
-- Name: property_photos_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_photos_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_photos_rec_id_seq OWNER TO doadmin;

--
-- Name: property_photos_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_photos_rec_id_seq OWNED BY public.property_photos.rec_id;


--
-- Name: property_rates; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_rates (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    rate_key text NOT NULL,
    rate_type text NOT NULL,
    rate_value numeric(11,4) NOT NULL,
    name_en text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    service_fee_exempt boolean DEFAULT false,
    tax_exempt boolean DEFAULT false
);


ALTER TABLE public.property_rates OWNER TO doadmin;

--
-- Name: property_rates_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_rates_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_rates_rec_id_seq OWNER TO doadmin;

--
-- Name: property_rates_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_rates_rec_id_seq OWNED BY public.property_rates.rec_id;


--
-- Name: property_status_history; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_status_history (
    rec_id bigint NOT NULL,
    listing_id uuid NOT NULL,
    to_status text NOT NULL,
    from_status text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_status_history OWNER TO doadmin;

--
-- Name: property_status_history_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_status_history_rec_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_status_history_rec_id_seq OWNER TO doadmin;

--
-- Name: property_status_history_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_status_history_rec_id_seq OWNED BY public.property_status_history.rec_id;


--
-- Name: property_synced_calendars; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_synced_calendars (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    url character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    synced_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_synced_calendars OWNER TO doadmin;

--
-- Name: property_synced_calendars_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_synced_calendars_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_synced_calendars_rec_id_seq OWNER TO doadmin;

--
-- Name: property_synced_calendars_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_synced_calendars_rec_id_seq OWNED BY public.property_synced_calendars.rec_id;


--
-- Name: property_synced_unavailabilities; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_synced_unavailabilities (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    calendar_id integer NOT NULL,
    delta_start timestamp with time zone NOT NULL,
    delta_end timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_synced_unavailabilities OWNER TO doadmin;

--
-- Name: property_synced_unavailabilities_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_synced_unavailabilities_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_synced_unavailabilities_rec_id_seq OWNER TO doadmin;

--
-- Name: property_synced_unavailabilities_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_synced_unavailabilities_rec_id_seq OWNED BY public.property_synced_unavailabilities.rec_id;


--
-- Name: property_tags; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_tags (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    tag text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.property_tags OWNER TO doadmin;

--
-- Name: property_tags_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_tags_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_tags_rec_id_seq OWNER TO doadmin;

--
-- Name: property_tags_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_tags_rec_id_seq OWNED BY public.property_tags.rec_id;


--
-- Name: property_types_type_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_types_type_id_seq
    START WITH 1020
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_types_type_id_seq OWNER TO doadmin;

--
-- Name: property_types; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_types (
    type_id integer DEFAULT nextval('public.property_types_type_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL
);


ALTER TABLE public.property_types OWNER TO doadmin;

--
-- Name: property_unavailabilities; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_unavailabilities (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    delta_start timestamp with time zone NOT NULL,
    delta_end timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    source text DEFAULT 'host'::text NOT NULL,
    booking_id text
);


ALTER TABLE public.property_unavailabilities OWNER TO doadmin;

--
-- Name: property_unavailabilities_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_unavailabilities_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_unavailabilities_rec_id_seq OWNER TO doadmin;

--
-- Name: property_unavailabilities_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_unavailabilities_rec_id_seq OWNED BY public.property_unavailabilities.rec_id;


--
-- Name: rates; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.rates (
    rate_id integer NOT NULL,
    rate_key text NOT NULL,
    rate_type text NOT NULL,
    base_value numeric(11,4) NOT NULL,
    name_en text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.rates OWNER TO doadmin;

--
-- Name: rates_rate_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.rates_rate_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.rates_rate_id_seq OWNER TO doadmin;

--
-- Name: rates_rate_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.rates_rate_id_seq OWNED BY public.rates.rate_id;


--
-- Name: room_types_room_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.room_types_room_id_seq
    START WITH 1100
    INCREMENT BY 1
    MINVALUE 1000
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_types_room_id_seq OWNER TO doadmin;

--
-- Name: room_types; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.room_types (
    room_id integer DEFAULT nextval('public.room_types_room_id_seq'::regclass) NOT NULL,
    locale_key text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    name_en text NOT NULL
);


ALTER TABLE public.room_types OWNER TO doadmin;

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
-- Name: third_party_property_photos; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.third_party_property_photos (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    pic_url text NOT NULL,
    photo_id uuid NOT NULL,
    reference_id text NOT NULL,
    ordinal integer NOT NULL,
    status text NOT NULL,
    caption text,
    height integer,
    width integer,
    is_cover_photo boolean GENERATED ALWAYS AS ((ordinal = 1)) STORED NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.third_party_property_photos OWNER TO doadmin;

--
-- Name: third_party_property_photos_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.third_party_property_photos_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.third_party_property_photos_rec_id_seq OWNER TO doadmin;

--
-- Name: third_party_property_photos_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.third_party_property_photos_rec_id_seq OWNED BY public.third_party_property_photos.rec_id;


--
-- Name: cancellation_policies cancellation_policy_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.cancellation_policies ALTER COLUMN cancellation_policy_id SET DEFAULT nextval('public.cancellation_policies_cancellation_policy_id_seq'::regclass);


--
-- Name: municipal_registrations rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.municipal_registrations ALTER COLUMN rec_id SET DEFAULT nextval('public.municipal_registrations_rec_id_seq'::regclass);


--
-- Name: property_amenities rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_amenities ALTER COLUMN rec_id SET DEFAULT nextval('public.property_amenities_rec_id_seq'::regclass);


--
-- Name: property_amenity_details rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_amenity_details ALTER COLUMN rec_id SET DEFAULT nextval('public.listing_amenities_rec_id_seq'::regclass);


--
-- Name: property_amenity_subdetails rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_amenity_subdetails ALTER COLUMN rec_id SET DEFAULT nextval('public.property_amenity_subdetails_rec_id_seq'::regclass);


--
-- Name: property_bathrooms rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_bathrooms ALTER COLUMN rec_id SET DEFAULT nextval('public.property_bathrooms_rec_id_seq'::regclass);


--
-- Name: property_bedrooms rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_bedrooms ALTER COLUMN rec_id SET DEFAULT nextval('public.property_bedrooms_rec_id_seq'::regclass);


--
-- Name: property_booking_processes rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_booking_processes ALTER COLUMN rec_id SET DEFAULT nextval('public.property_booking_processes_rec_id_seq'::regclass);


--
-- Name: property_custom_amenities rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_custom_amenities ALTER COLUMN rec_id SET DEFAULT nextval('public.property_custom_amenities_rec_id_seq'::regclass);


--
-- Name: property_custom_amenity_details rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_custom_amenity_details ALTER COLUMN rec_id SET DEFAULT nextval('public.property_custom_amenity_details_rec_id_seq'::regclass);


--
-- Name: property_date_range_rates rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_date_range_rates ALTER COLUMN rec_id SET DEFAULT nextval('public.property_date_range_rates_rec_id_seq'::regclass);


--
-- Name: property_event_parties rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_event_parties ALTER COLUMN rec_id SET DEFAULT nextval('public.property_event_parties_rec_id_seq'::regclass);


--
-- Name: property_flex_check_in_check_out_days rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_flex_check_in_check_out_days ALTER COLUMN rec_id SET DEFAULT nextval('public.property_flex_check_in_check_out_days_rec_id_seq'::regclass);


--
-- Name: property_flex_minimum_stays rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_flex_minimum_stays ALTER COLUMN rec_id SET DEFAULT nextval('public.property_flex_minimum_stays_rec_id_seq'::regclass);


--
-- Name: property_listings rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_listings ALTER COLUMN rec_id SET DEFAULT nextval('public.property_listings_rec_id_seq'::regclass);


--
-- Name: property_pets rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_pets ALTER COLUMN rec_id SET DEFAULT nextval('public.property_pets_rec_id_seq'::regclass);


--
-- Name: property_photos rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_photos ALTER COLUMN rec_id SET DEFAULT nextval('public.property_photos_rec_id_seq'::regclass);


--
-- Name: property_rates rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_rates ALTER COLUMN rec_id SET DEFAULT nextval('public.property_rates_rec_id_seq'::regclass);


--
-- Name: property_status_history rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_status_history ALTER COLUMN rec_id SET DEFAULT nextval('public.property_status_history_rec_id_seq'::regclass);


--
-- Name: property_synced_calendars rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_synced_calendars ALTER COLUMN rec_id SET DEFAULT nextval('public.property_synced_calendars_rec_id_seq'::regclass);


--
-- Name: property_synced_unavailabilities rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_synced_unavailabilities ALTER COLUMN rec_id SET DEFAULT nextval('public.property_synced_unavailabilities_rec_id_seq'::regclass);


--
-- Name: property_tags rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_tags ALTER COLUMN rec_id SET DEFAULT nextval('public.property_tags_rec_id_seq'::regclass);


--
-- Name: property_unavailabilities rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_unavailabilities ALTER COLUMN rec_id SET DEFAULT nextval('public.property_unavailabilities_rec_id_seq'::regclass);


--
-- Name: rates rate_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.rates ALTER COLUMN rate_id SET DEFAULT nextval('public.rates_rate_id_seq'::regclass);


--
-- Name: third_party_property_photos rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.third_party_property_photos ALTER COLUMN rec_id SET DEFAULT nextval('public.third_party_property_photos_rec_id_seq'::regclass);


--
-- Name: cancellation_policies cancellation_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.cancellation_policies
    ADD CONSTRAINT cancellation_policies_pkey PRIMARY KEY (cancellation_policy_id);


--
-- Name: municipal_registrations municipal_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.municipal_registrations
    ADD CONSTRAINT municipal_registrations_pkey PRIMARY KEY (rec_id);


--
-- Name: property_amenity_subdetails property_amenity_subdetails_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_amenity_subdetails
    ADD CONSTRAINT property_amenity_subdetails_pkey PRIMARY KEY (rec_id);


--
-- Name: property_date_range_rates property_date_range_rates_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_date_range_rates
    ADD CONSTRAINT property_date_range_rates_pkey PRIMARY KEY (rec_id);


--
-- Name: property_synced_unavailabilities property_synced_unavailabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_synced_unavailabilities
    ADD CONSTRAINT property_synced_unavailabilities_pkey PRIMARY KEY (rec_id);


--
-- Name: third_party_property_photos third_party_property_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.third_party_property_photos
    ADD CONSTRAINT third_party_property_photos_pkey PRIMARY KEY (rec_id);


--
-- Name: idx_addresses_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_addresses_listing_id ON public.addresses USING btree (listing_id);


--
-- Name: idx_addresses_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_addresses_status ON public.addresses USING btree (status);


--
-- Name: idx_amenity_categories_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_categories_locale_key ON public.amenity_categories USING btree (locale_key);


--
-- Name: idx_amenity_categories_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_categories_status ON public.amenity_categories USING btree (status);


--
-- Name: idx_amenity_details_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_details_locale_key ON public.amenity_details USING btree (locale_key);


--
-- Name: idx_amenity_details_parent_subcategory_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_details_parent_subcategory_id ON public.amenity_details USING btree (parent_subcategory_id);


--
-- Name: idx_amenity_details_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_details_status ON public.amenity_details USING btree (status);


--
-- Name: idx_amenity_options_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_options_locale_key ON public.amenity_options USING btree (locale_key);


--
-- Name: idx_amenity_options_parent_detail_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_options_parent_detail_id ON public.amenity_options USING btree (parent_detail_id);


--
-- Name: idx_amenity_options_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_options_status ON public.amenity_options USING btree (status);


--
-- Name: idx_amenity_subcategories_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_subcategories_locale_key ON public.amenity_subcategories USING btree (locale_key);


--
-- Name: idx_amenity_subcategories_parent_category_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_subcategories_parent_category_id ON public.amenity_subcategories USING btree (parent_category_id);


--
-- Name: idx_amenity_subcategories_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_subcategories_status ON public.amenity_subcategories USING btree (status);


--
-- Name: idx_amenity_subdetails_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_subdetails_locale_key ON public.amenity_subdetails USING btree (locale_key);


--
-- Name: idx_amenity_subdetails_parent_option_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_subdetails_parent_option_locale_key ON public.amenity_subdetails USING btree (parent_option_locale_key);


--
-- Name: idx_amenity_subdetails_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_subdetails_status ON public.amenity_subdetails USING btree (status);


--
-- Name: idx_amenity_suboptions_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_suboptions_locale_key ON public.amenity_suboptions USING btree (locale_key);


--
-- Name: idx_amenity_suboptions_parent_subdetail_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_suboptions_parent_subdetail_locale_key ON public.amenity_suboptions USING btree (parent_subdetail_locale_key);


--
-- Name: idx_amenity_suboptions_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_amenity_suboptions_status ON public.amenity_suboptions USING btree (status);


--
-- Name: idx_bathroom_types_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_bathroom_types_status ON public.bathroom_types USING btree (status);


--
-- Name: idx_bed_types_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_bed_types_status ON public.bed_types USING btree (status);


--
-- Name: idx_booking_process_options_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_booking_process_options_locale_key ON public.booking_process_options USING btree (locale_key);


--
-- Name: idx_booking_process_options_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_booking_process_options_status ON public.booking_process_options USING btree (status);


--
-- Name: idx_booking_process_options_type; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_booking_process_options_type ON public.booking_process_options USING btree (type);


--
-- Name: idx_canc_pol_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_canc_pol_status ON public.cancellation_policies USING btree (status);


--
-- Name: idx_event_parties_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_event_parties_status ON public.event_parties USING btree (status);


--
-- Name: idx_fms_end_date; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_fms_end_date ON public.property_flex_minimum_stays USING btree (end_date);


--
-- Name: idx_host_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_host_id_idx ON public.property_listings USING btree (host_id);


--
-- Name: idx_listing_status_history; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_listing_status_history ON public.property_status_history USING btree (listing_id);


--
-- Name: idx_mr_listing_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_mr_listing_id_idx ON public.municipal_registrations USING btree (listing_id);


--
-- Name: idx_mr_reg_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_mr_reg_id_idx ON public.municipal_registrations USING btree (registration_id);


--
-- Name: idx_p_bath_listing_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_p_bath_listing_id_idx ON public.property_bathrooms USING btree (listing_id);


--
-- Name: idx_p_bed_bedroom_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_p_bed_bedroom_id_idx ON public.property_bedrooms USING btree (bedroom_id);


--
-- Name: idx_p_bed_listing_id_bedroom_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_p_bed_listing_id_bedroom_id_idx ON public.property_bedrooms USING btree (listing_id, bedroom_id);


--
-- Name: idx_p_bed_listing_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_p_bed_listing_id_idx ON public.property_bedrooms USING btree (listing_id);


--
-- Name: idx_p_rates_listing_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_p_rates_listing_id_idx ON public.property_rates USING btree (listing_id);


--
-- Name: idx_p_rates_rate_key_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_p_rates_rate_key_idx ON public.property_rates USING btree (rate_key);


--
-- Name: idx_p_rates_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_p_rates_status ON public.property_rates USING btree (status);


--
-- Name: idx_pet_options_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_pet_options_status ON public.pet_options USING btree (status);


--
-- Name: idx_pet_options_type; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_pet_options_type ON public.pet_options USING btree (type);


--
-- Name: idx_property_amenities_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenities_listing_id ON public.property_amenities USING btree (listing_id);


--
-- Name: idx_property_amenities_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenities_status ON public.property_amenities USING btree (status);


--
-- Name: idx_property_amenities_subcategory_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenities_subcategory_locale_key ON public.property_amenities USING btree (subcategory_locale_key);


--
-- Name: idx_property_amenity_details_amenity_detail_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_details_amenity_detail_locale_key ON public.property_amenity_details USING btree (amenity_detail_locale_key);


--
-- Name: idx_property_amenity_details_input_type; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_details_input_type ON public.property_amenity_details USING btree (input_type);


--
-- Name: idx_property_amenity_details_is_secret; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_details_is_secret ON public.property_amenity_details USING btree (is_secret);


--
-- Name: idx_property_amenity_details_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_details_listing_id ON public.property_amenity_details USING btree (listing_id);


--
-- Name: idx_property_amenity_details_parent_subcategory_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_details_parent_subcategory_locale_key ON public.property_amenity_details USING btree (parent_subcategory_locale_key);


--
-- Name: idx_property_amenity_details_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_details_status ON public.property_amenity_details USING btree (status);


--
-- Name: idx_property_amenity_subdetails_input_type; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_subdetails_input_type ON public.property_amenity_subdetails USING btree (input_type);


--
-- Name: idx_property_amenity_subdetails_input_value; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_subdetails_input_value ON public.property_amenity_subdetails USING btree (input_value);


--
-- Name: idx_property_amenity_subdetails_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_subdetails_listing_id ON public.property_amenity_subdetails USING btree (listing_id);


--
-- Name: idx_property_amenity_subdetails_parent_option_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_subdetails_parent_option_locale_key ON public.property_amenity_subdetails USING btree (parent_option_locale_key);


--
-- Name: idx_property_amenity_subdetails_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_subdetails_status ON public.property_amenity_subdetails USING btree (status);


--
-- Name: idx_property_amenity_subdetails_subdetail_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_amenity_subdetails_subdetail_locale_key ON public.property_amenity_subdetails USING btree (subdetail_locale_key);


--
-- Name: idx_property_booking_processes_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_booking_processes_listing_id ON public.property_booking_processes USING btree (listing_id);


--
-- Name: idx_property_booking_processes_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_booking_processes_status ON public.property_booking_processes USING btree (status);


--
-- Name: idx_property_booking_processes_type; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_booking_processes_type ON public.property_booking_processes USING btree (type);


--
-- Name: idx_property_booking_processes_verification_tier; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_booking_processes_verification_tier ON public.property_booking_processes USING btree (verification_tier);


--
-- Name: idx_property_custom_amenities_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenities_listing_id ON public.property_custom_amenities USING btree (listing_id);


--
-- Name: idx_property_custom_amenities_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenities_locale_key ON public.property_custom_amenities USING btree (locale_key);


--
-- Name: idx_property_custom_amenities_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenities_status ON public.property_custom_amenities USING btree (status);


--
-- Name: idx_property_custom_amenity_details_amenity_detail_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenity_details_amenity_detail_locale_key ON public.property_custom_amenity_details USING btree (amenity_detail_locale_key);


--
-- Name: idx_property_custom_amenity_details_input_value; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenity_details_input_value ON public.property_custom_amenity_details USING btree (input_value);


--
-- Name: idx_property_custom_amenity_details_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenity_details_listing_id ON public.property_custom_amenity_details USING btree (listing_id);


--
-- Name: idx_property_custom_amenity_details_parent_custom_amenity_local; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenity_details_parent_custom_amenity_local ON public.property_custom_amenity_details USING btree (parent_custom_amenity_locale_key);


--
-- Name: idx_property_custom_amenity_details_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_custom_amenity_details_status ON public.property_custom_amenity_details USING btree (status);


--
-- Name: idx_property_date_range_rates_end_date; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_date_range_rates_end_date ON public.property_date_range_rates USING btree (end_date);


--
-- Name: idx_property_date_range_rates_flex_cico_days_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_date_range_rates_flex_cico_days_id ON public.property_date_range_rates USING btree (flex_cico_days_id);


--
-- Name: idx_property_date_range_rates_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_date_range_rates_listing_id ON public.property_date_range_rates USING btree (listing_id);


--
-- Name: idx_property_date_range_rates_rate_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_date_range_rates_rate_key ON public.property_date_range_rates USING btree (rate_key);


--
-- Name: idx_property_date_range_rates_start_date; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_date_range_rates_start_date ON public.property_date_range_rates USING btree (start_date);


--
-- Name: idx_property_date_range_rates_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_date_range_rates_status ON public.property_date_range_rates USING btree (status);


--
-- Name: idx_property_event_parties_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_event_parties_listing_id ON public.property_event_parties USING btree (listing_id);


--
-- Name: idx_property_event_parties_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_event_parties_status ON public.property_event_parties USING btree (status);


--
-- Name: idx_property_flex_check_in_check_out_days_end_date; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_flex_check_in_check_out_days_end_date ON public.property_flex_check_in_check_out_days USING btree (end_date);


--
-- Name: idx_property_flex_check_in_check_out_days_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_flex_check_in_check_out_days_listing_id ON public.property_flex_check_in_check_out_days USING btree (listing_id);


--
-- Name: idx_property_flex_check_in_check_out_days_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_flex_check_in_check_out_days_status ON public.property_flex_check_in_check_out_days USING btree (status);


--
-- Name: idx_property_flex_minimum_stays_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_flex_minimum_stays_listing_id ON public.property_flex_minimum_stays USING btree (listing_id);


--
-- Name: idx_property_flex_minimum_stays_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_flex_minimum_stays_status ON public.property_flex_minimum_stays USING btree (status);


--
-- Name: idx_property_listings_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_listings_status ON public.property_listings USING btree (status);


--
-- Name: idx_property_pets_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_pets_listing_id ON public.property_pets USING btree (listing_id);


--
-- Name: idx_property_pets_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_pets_status ON public.property_pets USING btree (status);


--
-- Name: idx_property_photos_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_photos_listing_id ON public.property_photos USING btree (listing_id);


--
-- Name: idx_property_photos_photo_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_photos_photo_id ON public.property_photos USING btree (photo_id);


--
-- Name: idx_property_photos_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_photos_status ON public.property_photos USING btree (status);


--
-- Name: idx_property_synced_calendars_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_synced_calendars_listing_id ON public.property_synced_calendars USING btree (listing_id);


--
-- Name: idx_property_synced_unavailabilities_calendar_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_synced_unavailabilities_calendar_id ON public.property_synced_unavailabilities USING btree (calendar_id);


--
-- Name: idx_property_synced_unavailabilities_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_synced_unavailabilities_listing_id ON public.property_synced_unavailabilities USING btree (listing_id);


--
-- Name: idx_property_types_locale_key; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_types_locale_key ON public.property_types USING btree (locale_key);


--
-- Name: idx_property_types_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_types_status ON public.property_types USING btree (status);


--
-- Name: idx_property_unavailabilities_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_property_unavailabilities_listing_id ON public.property_unavailabilities USING btree (listing_id);


--
-- Name: idx_psu_end_date; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_psu_end_date ON public.property_synced_unavailabilities USING btree (delta_end);


--
-- Name: idx_rates_rate_key_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_rates_rate_key_idx ON public.rates USING btree (rate_key);


--
-- Name: idx_room_types_status; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_room_types_status ON public.room_types USING btree (status);


--
-- Name: idx_third_party_photos_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_third_party_photos_listing_id ON public.third_party_property_photos USING btree (listing_id);


--
-- Name: idx_third_party_photos_ordinal; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_third_party_photos_ordinal ON public.third_party_property_photos USING btree (ordinal);


--
-- Name: idx_third_party_photos_photo_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_third_party_photos_photo_id ON public.third_party_property_photos USING btree (photo_id);


--
-- Name: idx_third_party_photos_reference_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_third_party_photos_reference_id ON public.third_party_property_photos USING btree (reference_id);


--
-- Name: pl_third_party_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX pl_third_party_id_idx ON public.property_listings USING btree (third_party_id);


--
-- Name: ptags_lising_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX ptags_lising_id_idx ON public.property_tags USING btree (listing_id);


--
-- Name: ptags_tag_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX ptags_tag_idx ON public.property_tags USING btree (tag);


--
-- PostgreSQL database dump complete
--


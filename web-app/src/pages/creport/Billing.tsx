import {
  App,
  Button,
  Input,
  Modal,
  Table,
  type TableProps,
  message as antdMessage,
  Upload,
  Tag,
  Select,
  DatePicker,
  Popover,
} from "antd";
import { Edit, Filter, Import, Trash } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import type {
  IActionPage,
  IBilling,
  IMitra,
  IPageProps,
  IProduct,
  IUser,
} from "../../libs/interface";
import type { HookAPI } from "antd/es/modal/useModal";
import api from "../../libs/api";
import useContext from "../../libs/context";
import { IDRFormat } from "../utils/utilForm";
import moment from "moment";
import {
  CloseOutlined,
  DownloadOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { ExportData } from "../../libs/helper";
import dayjs from "dayjs";
const { RangePicker } = DatePicker;

export default function DataBilling() {
  const [loading, setLoading] = useState(false);
  const [pageprops, setPageprops] = useState<IPageProps<IBilling>>({
    page: 1,
    limit: 10,
    data: [],
    total: 0,
    search: "",
    backdate: "",
    mitraId: "",
    productId: "",
    bill_status: "",
    col: "",
  });
  const [action, setAction] = useState<IActionPage<IBilling>>({
    upsert: false,
    delete: false,
    process: false,
    record: undefined,
  });
  const [mitras, setMitras] = useState<IMitra[]>([]);
  const [products, setProducts] = useState<IProduct[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [selectedRows, setSelectedRows] = useState<IBilling[]>([]);
  const [showProcess, setShowProcess] = useState(false);
  const [showUpdate, setShowUpdate] = useState(false);
  const [updateRecord, setUpdateRecord] = useState<IBilling | undefined>();
  const [users, setUsers] = useState<IUser[]>([]);
  const { modal } = App.useApp();
  const { hasAccess } = useContext((state: any) => state);

  const getData = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.append("page", pageprops.page.toString());
    params.append("limit", pageprops.limit.toString());
    if (pageprops.search) {
      params.append("search", pageprops.search);
    }
    if (pageprops.backdate) {
      params.append("backdate", pageprops.backdate);
    }
    if (pageprops.productId) {
      params.append("productId", pageprops.productId);
    }
    if (pageprops.mitraId) {
      params.append("mitraId", pageprops.mitraId);
    }
    if (pageprops.bill_status) {
      params.append("bill_status", pageprops.bill_status);
    }
    if (pageprops.col) {
      params.append("col", pageprops.col);
    }
    await api
      .request({
        url: `${import.meta.env.VITE_API_URL}/billing?${params.toString()}`,
        method: "GET",
      })
      .then((res) =>
        setPageprops((prev) => ({
          ...prev,
          data: res.data.data,
          total: res.data.total,
        })),
      );
    setLoading(false);
  };

  useEffect(() => {
    const timeout = setTimeout(async () => {
      await getData();
    }, 200);
    return () => clearTimeout(timeout);
  }, [
    pageprops.page,
    pageprops.limit,
    pageprops.search,
    pageprops.backdate,
    pageprops.mitraId,
    pageprops.productId,
    pageprops.bill_status,
    pageprops.col,
  ]);

  useEffect(() => {
    (async () => {
      await Promise.all([
        api
          .request({
            method: "GET",
            url: "/mitra",
            params: { limit: 5000 },
          })
          .then((res) => setMitras(res.data.data)),
        api
          .request({
            method: "GET",
            url: "/producttype",
          })
          .then((res) =>
            setProducts(res.data.data.flatMap((d: any) => d.Product)),
          ),
        api
          .request({
            method: "GET",
            url: "/user",
            params: { limit: 500 },
          })
          .then((res) => setUsers(res.data.data)),
      ]);
    })();
  }, []);

  const columns: TableProps<IBilling>["columns"] = [
    {
      title: "ID",
      key: "id",
      dataIndex: "id",
      render(_value, record, index) {
        return (
          <>
            <div>{(pageprops.page - 1) * pageprops.limit + index + 1}</div>
            <div className="text-xs opacity-80">
              {record.Submission?.account_number}
            </div>
          </>
        );
      },
    },
    {
      title: "Nasabah",
      key: "name",
      dataIndex: "name",
      fixed: window && window.innerWidth > 600 ? "left" : false,
      render(_value, record) {
        return (
          <div>
            <div>{record.Submission?.Debitur.fullname || record.name}</div>
            <div className="text-xs opacity-80">
              {record.Submission?.Debitur?.cif}
            </div>
          </div>
        );
      },
    },
    {
      title: "Mitra",
      key: "mitra",
      dataIndex: "mitra",
      render(_value, record) {
        return (
          <div>
            <div>{record.Mitra?.name}</div>
            <div className="text-xs opacity-80">
              {record.Submission?.Product?.name}
            </div>
          </div>
        );
      },
    },
    {
      title: "Rekening",
      key: "rek",
      dataIndex: "rek",
      render(_value, record) {
        return (
          <div>
            <div>{record.Submission?.account_number}</div>
            <div className="text-xs opacity-80">Kol: {record.col}</div>
          </div>
        );
      },
    },
    {
      title: "Nominal",
      key: "value",
      dataIndex: "value",
      render(_value, record) {
        return (
          <div>
            <div>Tagihan : {IDRFormat(record.value)}</div>
            <div>Realisasi : {IDRFormat(record.realize_value)}</div>
          </div>
        );
      },
    },
    {
      title: "Tanggal",
      key: "tgl",
      dataIndex: "tgl",
      render(_value, record) {
        return (
          <div>
            <div> {moment(record.bill_date).format("DD/MM/YYYY")}</div>
          </div>
        );
      },
    },
    {
      title: "Status",
      key: "status",
      dataIndex: "status",
      render(_value, record) {
        return (
          <div className="flex justify-center">
            <Tag
              color={
                record.bill_status === "BAYAR"
                  ? "green"
                  : record.bill_status === "BELUMBAYAR"
                    ? "red"
                    : "cyan"
              }
              variant="solid"
            >
              {record.bill_status}
            </Tag>
          </div>
        );
      },
    },
    {
      title: "AO",
      key: "ao",
      dataIndex: "ao",
      render(_value, record) {
        return (
          <div className="">
            <div>{record.User?.fullname}</div>
            <div>{record.User?.nip}</div>
          </div>
        );
      },
    },
    {
      title: "Aksi",
      key: "action",
      dataIndex: "action",
      render(_value, record, _index) {
        return (
          <div className="flex items-center gap-1">
            {hasAccess(window.location.pathname, "update") && (
              <Button
                icon={<Edit size={15} />}
                size="small"
                type="primary"
                ghost
                onClick={() => {
                  setUpdateRecord(record);
                  setShowUpdate(true);
                }}
              ></Button>
            )}
            {hasAccess(window.location.pathname, "delete") && (
              <Button
                icon={<Trash size={15} />}
                size="small"
                danger
                onClick={() => setAction({ ...action, delete: true, record })}
              ></Button>
            )}
          </div>
        );
      },
    },
  ];

  const content = (
    <div className="p-2 w-96 max-h-72 overflow-y-auto">
      <div className="flex flex-col w-full">
        <label className="mb-1 font-semibold text-gray-700 flex items-center gap-2">
          <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
          Mitra
        </label>
        <Select
          placeholder="Pilih mitra..."
          className="w-full"
          options={mitras.map((t) => ({ label: t.name, value: t.id }))}
          onChange={(val) =>
            setPageprops({ ...pageprops, mitraId: val, page: 1 })
          }
          allowClear
          value={pageprops.mitraId}
          optionFilterProp={"label"}
          showSearch
          size="small"
        />
      </div>
      <div className="flex flex-col w-full">
        <label className="mb-1 font-semibold text-gray-700 flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
          Produk/Segmentasi
        </label>
        <Select
          placeholder="Pilih produk/segmen..."
          className="w-full"
          options={products.map((t) => ({ label: t.name, value: t.id }))}
          onChange={(val) =>
            setPageprops({ ...pageprops, productId: val, page: 1 })
          }
          allowClear
          value={pageprops.productId}
          optionFilterProp={"label"}
          showSearch
          size="small"
        />
      </div>
      <div className="flex flex-col w-full">
        <label className="mb-1 font-semibold text-gray-700 flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
          Status
        </label>
        <Select
          placeholder="Pilih status..."
          className="w-full"
          options={[
            { label: "BAYAR", value: "BAYAR" },
            { label: "PARTIAL", value: "PARTIAL" },
            { label: "BELUM BAYAR", value: "BELUMBAYAR" },
          ]}
          onChange={(val) =>
            setPageprops({ ...pageprops, bill_status: val, page: 1 })
          }
          allowClear
          value={pageprops.bill_status}
          optionFilterProp={"label"}
          showSearch
          size="small"
        />
      </div>

      <div className="flex flex-col w-full">
        <label className="mb-1 font-semibold text-gray-700 flex items-center gap-2">
          <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
          Periode Tanggal
        </label>
        <RangePicker
          value={
            pageprops.backdate && [
              dayjs(pageprops.backdate[0]),
              dayjs(pageprops.backdate[1]),
            ]
          }
          onChange={(_date, datestr) =>
            setPageprops({ ...pageprops, backdate: datestr, page: 1 })
          }
          size="small"
          style={{ width: "100%" }}
        />
      </div>
      <div className="flex flex-col w-full">
        <label className="mb-1 font-semibold text-gray-700 flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
          Kolektibilitas
        </label>
        <Select
          placeholder="Pilih kol..."
          className="w-full"
          options={[
            { label: "1", value: "1" },
            { label: "2", value: "2" },
            { label: "3", value: "3" },
            { label: "4", value: "4" },
            { label: "5", value: "5" },
            { label: "6", value: "6" },
            { label: "KECUALIKAN WO", value: "NOT_WO" },
            { label: "NPL", value: "NPL" },
            { label: "LAR", value: "LAR" },
          ]}
          onChange={(val) => setPageprops({ ...pageprops, col: val, page: 1 })}
          allowClear
          value={pageprops.col}
          optionFilterProp={"label"}
          showSearch
          size="small"
        />
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button
          size="small"
          danger
          icon={<CloseOutlined />}
          onClick={() =>
            setPageprops({
              ...pageprops,
              backdate: "",
              productId: "",
              mitraId: "",
              page: 1,
            })
          }
        >
          Reset Filter
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      {/* --- HEADER --- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            Daftar Tagihan
          </h1>
        </div>
      </div>

      {/* --- FILTER & SEARCH --- */}
      <div className="bg-white p-2">
        <div className="bg-white  flex flex-wrap items-center gap-4 mb-2">
          <div className="flex-1 flex gap-2">
            {hasAccess(window.location.pathname, "write") && (
              <>
                <Button
                  onClick={() => setAction({ ...action, upsert: true })}
                  icon={<Import size={15} />}
                  type="primary"
                  size="small"
                >
                  Import
                </Button>
                {selectedRowKeys.length > 0 && (
                  <>
                    <Button
                      onClick={() => {
                        if (selectedRowKeys.length === pageprops.data.length) {
                          setSelectedRowKeys([]);
                          setSelectedRows([]);
                        } else {
                          setSelectedRowKeys(pageprops.data.map((d) => d.id));
                          setSelectedRows(pageprops.data);
                        }
                      }}
                      type="default"
                      size="small"
                    >
                      {selectedRowKeys.length === pageprops.data.length
                        ? "Batal Select All"
                        : "Select All"}
                    </Button>
                    <Button
                      onClick={() => setShowProcess(true)}
                      type="primary"
                      danger
                      size="small"
                    >
                      Proses ({selectedRowKeys.length})
                    </Button>
                  </>
                )}
              </>
            )}
            <Button
              onClick={() =>
                ExportData(
                  pageprops.data.map((d) => ({
                    cif: d.Submission?.Debitur.cif,
                    name: d.Submission?.Debitur.fullname,
                    norek: d.Submission?.account_number,
                    mitra: d.Mitra?.name,
                    plafond: d.plafond,
                    tenor: d.tenor,
                    awal_fasilitas: moment(d.start_at).format("DD/MM/YYYY"),
                    akhir_fasilitas: moment(d.end_at).format("DD/MM/YYYY"),
                    nominal_tagihan: d.value,
                    nominal_realisasi: d.realize_value,
                    tanggal_tagih: moment(d.bill_date).format("DD/MM/YYYY"),
                    status: d.bill_status,
                    periode: moment(d.periode).format("MMYYYY"),
                    col: d.col,
                    sisapokok: d.pkk,
                    ao: d.User.fullname,
                  })),
                  "data_tagihan",
                )
              }
              icon={<DownloadOutlined size={15} />}
              size="small"
            >
              Export
            </Button>
          </div>
          <div className="flex-1 flex items-center justify-end gap-2">
            <Input.Search
              type="text"
              placeholder="Cari Nama Kategori/ID..."
              className="w-full transition-all"
              size="small"
              width={200}
              style={{ width: 200 }}
              onChange={(e) =>
                setPageprops({ ...pageprops, search: e.target.value })
              }
            />
            <Popover
              content={content}
              title="⚙️ Filter Data"
              trigger="click"
              placement="topRight"
            >
              <Button
                size="small"
                type={
                  pageprops.mitraId ||
                  pageprops.productId ||
                  pageprops.status ||
                  pageprops.backdate
                    ? "primary"
                    : "default"
                }
                icon={<Filter size={14} />}
                className="flex items-center gap-1 text-sm"
              >
                Filter
              </Button>
            </Popover>
          </div>
        </div>

        <Table
          size="small"
          loading={loading}
          rowKey={"id"}
          bordered
          rowSelection={{
            selectedRowKeys: selectedRowKeys,
            onChange: (keys, rows) => {
              setSelectedRowKeys(keys);
              setSelectedRows(rows);
            },
          }}
          scroll={{
            x: "max-content",
            y: window.innerWidth > 600 ? "53vh" : "65vh",
          }}
          columns={columns}
          dataSource={pageprops.data}
          pagination={{
            current: pageprops.page,
            pageSize: pageprops.limit,
            total: pageprops.total,
            onChange: (page, pageSize) => {
              setPageprops((prev) => ({
                ...prev,
                page,
                limit: pageSize,
              }));
              setSelectedRowKeys([]);
              setSelectedRows([]);
            },
            pageSizeOptions: [10, 25, 50, 100, 500, 1000, 10000],
            size: "small",
          }}
        />
      </div>
      <UpsertData
        open={action.upsert}
        setOpen={(val: boolean) =>
          setAction({ ...action, upsert: val, record: undefined })
        }
        getData={getData}
        key={action.record ? "upsert" + action.record.id : "upsert"}
      />
      {action.delete && action.record && (
        <DeleteData
          open={action.delete}
          setOpen={(val: boolean) =>
            setAction({ ...action, delete: val, record: undefined })
          }
          record={action.record}
          getData={getData}
          hook={modal}
          key={"delete" + action.record.id}
        />
      )}
      {showProcess && (
        <ProcessData
          open={showProcess}
          setOpen={setShowProcess}
          selectedRows={selectedRows}
          getData={getData}
          hook={modal}
          onSuccess={() => {
            setSelectedRowKeys([]);
            setSelectedRows([]);
          }}
        />
      )}
      {showUpdate && updateRecord && (
        <UpdateData
          open={showUpdate}
          setOpen={setShowUpdate}
          record={updateRecord}
          getData={getData}
          hook={modal}
          users={users}
        />
      )}
    </div>
  );
}

const UpsertData = ({
  open,
  setOpen,
  getData,
}: {
  open: boolean;
  setOpen: Function;
  getData: Function;
}) => {
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState<any[]>([]);
  const [message, setMessage] = useState("");

  const handleFileChange = ({ fileList: newFileList }: any) => {
    // Membatasi hanya 1 file saja yang aktif di list
    setFileList(newFileList.slice(-1));
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (fileList.length === 0) {
      antdMessage.warning("Pilih file terlebih dahulu!");
      return;
    }

    const formData = new FormData();
    // fileList[0].originFileObj berisi file mentah yang dibutuhkan backend
    formData.append("file", fileList[0].originFileObj);

    setLoading(true);
    setMessage("");

    try {
      // PERBAIKAN: Di Axios, formData dikirim langsung sebagai argumen kedua
      const response = await api.post("/billing", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.status === 200) {
        // Menyesuaikan struktur response data dari backend Anda
        const resData = response.data;
        antdMessage.success("Data berhasil diimport!");
        setMessage(
          `Sukses: ${resData.message || "Berhasil"} (${resData.total_data || 0} data diproses)`,
        );
        setFileList([]); // Reset file list setelah sukses
        await getData();
      } else {
        setMessage(`Gagal: ${response.data?.message || "Terjadi kesalahan"}`);
      }
    } catch (error: any) {
      console.error("Error uploading file:", error);
      const errorMsg =
        error.response?.data?.message || "Terjadi kesalahan koneksi ke server.";
      antdMessage.error(errorMsg);
      setMessage(`Gagal: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        setOpen(false);
        setMessage("");
        setFileList([]);
      }}
      footer={null} // Menyembunyikan tombol bawaan modal agar serasi dengan form di dalam
      centered
      destroyOnHidden
      style={{ top: 20 }}
    >
      <div className="p-6 text-center">
        {/* Judul & Deskripsi */}
        <h2 className="text-2xl font-bold text-gray-800 mb-1">Import Data</h2>
        <p className="text-gray-500 text-sm mb-6">
          Unggah file Excel Anda untuk menambah data ke sistem.
        </p>

        {/* Banner Download Format Template */}
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-100 flex items-center justify-between text-left">
          <div>
            <p className="text-sm font-semibold text-blue-900 mb-0.5">
              Belum punya formatnya?
            </p>
            <p className="text-xs text-blue-700 m-0">
              Gunakan template standar agar tidak terjadi galat data.
            </p>
          </div>
          <a
            href="/upload-tagihan-example.xlsx"
            download="upload-tagihan-example.xlsx"
            className="no-underline"
          >
            <Button
              type="primary"
              ghost
              icon={<DownloadOutlined />}
              size="small"
            >
              Template
            </Button>
          </a>
        </div>

        {/* Form Utama */}
        <form onSubmit={handleUpload} className="space-y-4">
          <Upload
            beforeUpload={() => false} // Menahan auto-upload bawaan Antd
            fileList={fileList}
            onChange={handleFileChange}
            accept=".xlsx, .xls"
            maxCount={1}
            className="w-full block"
          >
            <Button
              icon={<UploadOutlined />}
              className="w-full h-11 border-dashed text-gray-600 hover:text-blue-500 hover:border-blue-500"
            >
              {fileList.length > 0 ? "Ganti File" : "Pilih File Excel / CSV"}
            </Button>
          </Upload>

          {/* Kotak Pesan Status */}
          {message && (
            <div
              className={`p-3 rounded-md text-sm font-medium ${message.startsWith("Gagal") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
            >
              {message}
            </div>
          )}

          {/* Tombol Aksi di dalam Modal */}
          <div className="flex gap-3 pt-2">
            <Button
              className="w-full h-10 border-gray-300 text-gray-600"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Batal
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              className="w-full h-10 bg-blue-600 hover:bg-blue-500 flex items-center justify-center"
            >
              {loading ? "Mengimport..." : "Upload & Import"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

const DeleteData = ({
  open,
  setOpen,
  record,
  getData,
  hook,
}: {
  open: boolean;
  setOpen: Function;
  record: IBilling;
  getData: Function;
  hook: HookAPI;
}) => {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    await api
      .request({
        url: import.meta.env.VITE_API_URL + "/billing?id=" + record?.id,
        method: "DELETE",
        headers: { "Content-Type": "Application/json" },
      })
      .then(async (res) => {
        if (res.status === 201 || res.status === 200) {
          hook.success({
            title: "BERHASIL",
            content: res.data.msg,
          });
          setOpen(false);
          getData && (await getData());
        } else {
          hook.error({
            title: "ERROR",
            content: res.data.msg,
          });
        }
      })
      .catch((err) => {
        console.log(err);
        hook.error({
          title: "ERROR",
          content: err.message || "Internal Server Error",
        });
      });
    setLoading(false);
  };
  return (
    <Modal
      open={open}
      title="Konfirmasi Hapus"
      onCancel={() => setOpen(false)}
      onOk={handleSubmit}
      okButtonProps={{ loading: loading }}
    >
      <div className="p-5">
        <p>Konfirmasi hapus data *{record.name}*?</p>
      </div>
    </Modal>
  );
};

const ProcessData = ({
  open,
  setOpen,
  selectedRows,
  getData,
  hook,
  onSuccess,
}: {
  open: boolean;
  setOpen: Function;
  selectedRows: IBilling[];
  getData: Function;
  hook: HookAPI;
  onSuccess: Function;
}) => {
  const [loading, setLoading] = useState(false);
  const [billStatus, setBillStatus] = useState<
    "BAYAR" | "PARTIAL" | "BELUMBAYAR"
  >("BAYAR");

  const handleSubmit = async () => {
    if (selectedRows.length === 0) {
      hook.warning({
        title: "Peringatan",
        content: "Pilih minimal 1 data untuk diproses",
      });
      return;
    }

    setLoading(true);
    try {
      const updatePromises = selectedRows.map((record) =>
        api.request({
          url: `${import.meta.env.VITE_API_URL}/billing/${record.id}`,
          method: "PUT",
          data: {
            realize_value: billStatus === "BAYAR" ? record.value : 0,
            bill_status: billStatus,
          },
          headers: { "Content-Type": "Application/json" },
        }),
      );

      const results = await Promise.all(updatePromises);
      const allSuccess = results.every(
        (res) => res.status === 200 || res.status === 201,
      );

      if (allSuccess) {
        hook.success({
          title: "BERHASIL",
          content: `${selectedRows.length} data tagihan berhasil diproses`,
        });
        setOpen(false);
        onSuccess && (await onSuccess());
        getData && (await getData());
      } else {
        hook.error({
          title: "ERROR",
          content: "Beberapa data gagal diproses",
        });
      }
    } catch (err: any) {
      console.log(err);
      hook.error({
        title: "ERROR",
        content: err.message || "Internal Server Error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Konfirmasi Proses Data"
      onCancel={() => setOpen(false)}
      onOk={handleSubmit}
      okButtonProps={{ loading: loading }}
      okText="Proses"
      cancelText="Batal"
    >
      <div className="p-5 space-y-4">
        <p className="text-sm">
          Anda akan memproses{" "}
          <strong>{selectedRows.length} data tagihan</strong>.
        </p>
        <p className="text-sm">Data akan diupdate dengan:</p>
        <ul className="text-sm space-y-2 ml-4 list-disc">
          <li>Tanggal Pembayaran: Hari ini</li>
          <li>Nilai Realisasi: Sesuai nilai tagihan</li>
          <li className="flex items-center gap-4">
            Status:
            <Select
              style={{ width: 200 }}
              value={billStatus}
              onChange={(value) =>
                setBillStatus(value as "BAYAR" | "PARTIAL" | "BELUMBAYAR")
              }
              size="small"
              options={[
                { label: "BAYAR", value: "BAYAR" },
                { label: "PARTIAL", value: "PARTIAL" },
                { label: "BELUMBAYAR", value: "BELUMBAYAR" },
              ]}
            />
          </li>
        </ul>
        <div className="bg-yellow-50 p-3 rounded text-sm text-yellow-700 border border-yellow-200">
          <strong>Perhatian:</strong> Proses ini tidak dapat dibatalkan setelah
          dikonfirmasi.
        </div>
      </div>
    </Modal>
  );
};

const UpdateData = ({
  open,
  setOpen,
  record,
  getData,
  hook,
  users,
}: {
  open: boolean;
  setOpen: Function;
  record: IBilling;
  getData: Function;
  hook: HookAPI;
  users: IUser[];
}) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: record.name,
    userId: record.userId,
    value: record.value || 0,
    realize_value: record.realize_value || 0,
    bill_date: record.bill_date ? moment(record.bill_date) : moment(),
    bill_status: record.bill_status || "BELUMBAYAR",
    realize_date: record.realize_date ? moment(record.realize_date) : null,
  });

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await api.request({
        url: `${import.meta.env.VITE_API_URL}/billing/${record.id}`,
        method: "PUT",
        data: {
          name: formData.name,
          userId: formData.userId,
          value: formData.value,
          realize_value: formData.realize_value,
          realize_date: formData.realize_date?.toDate(),
          bill_date: formData.bill_date.toDate(),
          bill_status: formData.bill_status,
        },
        headers: { "Content-Type": "Application/json" },
      });

      if (response.status === 200 || response.status === 201) {
        hook.success({
          title: "BERHASIL",
          content: "Data tagihan berhasil diupdate",
        });
        setOpen(false);
        getData && (await getData());
      } else {
        hook.error({
          title: "ERROR",
          content: response.data.msg || "Gagal mengupdate data",
        });
      }
    } catch (err: any) {
      console.log(err);
      hook.error({
        title: "ERROR",
        content: err.message || "Internal Server Error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Update Data Tagihan"
      onCancel={() => setOpen(false)}
      onOk={handleSubmit}
      okButtonProps={{ loading: loading }}
      okText="Simpan"
      cancelText="Batal"
      width={500}
      style={{ top: 20 }}
    >
      <div className="p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Nama Nasabah</label>
          <Input
            type="text"
            value={formData.name || ""}
            onChange={(e) =>
              setFormData({
                ...formData,
                name: e.target.value,
              })
            }
            disabled
            placeholder="Masukkan nama nasabah"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Nominal Tagihan
          </label>
          <Input
            type="number"
            value={formData.value}
            onChange={(e) =>
              setFormData({
                ...formData,
                value: parseFloat(e.target.value) || 0,
              })
            }
            placeholder="Masukkan nominal tagihan"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Nilai Realisasi
          </label>
          <Input
            type="number"
            value={formData.realize_value}
            onChange={(e) =>
              setFormData({
                ...formData,
                realize_value: parseFloat(e.target.value) || 0,
              })
            }
            placeholder="Masukkan nilai realisasi"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Tanggal Tagihan
          </label>
          <input
            type="date"
            value={formData.bill_date.format("YYYY-MM-DD")}
            onChange={(e) =>
              setFormData({
                ...formData,
                bill_date: moment(e.target.value),
              })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Tanggal Pembayaran
          </label>
          <input
            type="date"
            value={
              formData.realize_date
                ? formData.realize_date.format("YYYY-MM-DD")
                : undefined
            }
            onChange={(e) =>
              setFormData({
                ...formData,
                realize_date: moment(e.target.value),
              })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">AO</label>
          <Select
            optionFilterProp={"label"}
            value={formData.userId}
            options={users.map((u) => ({
              label: `${u.fullname} (${u.nip})`,
              value: u.id,
            }))}
            onChange={(e) =>
              setFormData({
                ...formData,
                userId: e,
              })
            }
            style={{ width: "100%" }}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={formData.bill_status}
            onChange={(e) =>
              setFormData({ ...formData, bill_status: e.target.value as any })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded"
          >
            <option value="BELUMBAYAR">Belum Bayar</option>
            <option value="PARTIAL">Partial</option>
            <option value="BAYAR">Bayar</option>
          </select>
        </div>
      </div>
    </Modal>
  );
};
